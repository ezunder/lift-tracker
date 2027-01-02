import Dexie, { type EntityTable } from 'dexie';
import { db, getKV, setKV } from './db.ts';
import { DATA_FILE_EXT, DATA_FILE_TYPE, saveFile } from './files.ts';
import { setOf, type InSet } from './photoSets.ts';
import type { Exercise, KV, Photo, Routine, SetRow, VictoryPicture, Workout, WorkoutNote } from './types.ts';

/** 2 added end-of-workout pictures. 3 made pictures optional (withPictures). 4 added workout notes. */
export const BACKUP_VERSION = 4;

export interface BackupVictory {
  id: number;
  addedAt: number;
  type: string;
  data: string;
}

export interface BackupPhoto extends InSet {
  id: number;
  exerciseId: number;
  position: number;
  type: string;
  /** Base64 image data. */
  data: string;
}

/**
 * A copy of the app's data, saved as one file of JSON (named .txt; see files.ts). Ordinary backups leave out exercise photos and
 * end-of-workout pictures to stay small; a full backup includes them. Pictures are also kept in picture packs.
 */
export interface BackupFile {
  app: 'lift-tracker';
  version: number;
  createdAt: number;
  /** Whether pictures are included. Missing in older backups, which always included them. */
  withPictures?: boolean;
  exercises: Exercise[];
  routines: Routine[];
  workouts: Workout[];
  sets: SetRow[];
  /** Missing before version 4. */
  workoutNotes?: WorkoutNote[];
  photos: BackupPhoto[];
  /** Missing in version 1 backups. */
  victory?: BackupVictory[];
  settings: KV[];
}

export interface BackupCounts {
  exercises: number;
  routines: number;
  workouts: number;
  sets: number;
  photos: number;
  victory: number;
}

/** Not part of backups: the workout in progress, and reminders' bookkeeping for this phone. */
const LOCAL_ONLY_KEYS = new Set([
  'draft',
  'lastSavedCopy',
  'backupReminderSnoozedUntil',
  'picturesChangedAt',
  'picturesSavedAt',
  'pictureReminderSnoozedUntil',
]);

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function base64ToBlob(data: string, type: string): Blob {
  const bin = atob(data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

/** Whether a backup carries pictures: full backups do, as did every backup before version 3. */
export const hasPictures = (b: BackupFile) => b.withPictures ?? true;

export async function createBackup({ pictures = false } = {}): Promise<BackupFile> {
  const [exercises, routines, workouts, sets, workoutNotes, photos, victory, kv] = await db.transaction(
    'r',
    [db.exercises, db.routines, db.workouts, db.sets, db.notes, db.photos, db.victory, db.kv],
    () =>
      Promise.all([
        db.exercises.toArray(),
        db.routines.toArray(),
        db.workouts.toArray(),
        db.sets.toArray(),
        db.notes.toArray(),
        pictures ? db.photos.toArray() : [],
        pictures ? db.victory.toArray() : [],
        db.kv.toArray(),
      ]),
  );
  return {
    app: 'lift-tracker',
    version: BACKUP_VERSION,
    createdAt: Date.now(),
    withPictures: pictures,
    exercises,
    routines,
    workouts,
    sets,
    workoutNotes,
    photos: await Promise.all(
      photos.map(async (p: Photo) => ({
        id: p.id!,
        exerciseId: p.exerciseId,
        position: p.position,
        ...setOf(p),
        type: p.blob.type || 'image/jpeg',
        data: await blobToBase64(p.blob),
      })),
    ),
    victory: await Promise.all(
      victory.map(async (v: VictoryPicture) => ({ id: v.id!, addedAt: v.addedAt, type: v.blob.type || 'image/jpeg', data: await blobToBase64(v.blob) })),
    ),
    settings: kv.filter((k) => !LOCAL_ONLY_KEYS.has(k.key)),
  };
}

export function countBackup(b: BackupFile): BackupCounts {
  return { exercises: b.exercises.length, routines: b.routines.length, workouts: b.workouts.length, sets: b.sets.length, photos: b.photos.length, victory: b.victory?.length ?? 0 };
}

const isNum = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const isText = (v: unknown) => typeof v === 'string';

/** Whether everything the app can't do without is there, so a damaged file is refused rather than restored. */
function isWhole(b: BackupFile): boolean {
  return (
    b.exercises.every((e) => isNum(e?.id) && isText(e.name) && !!e.name.trim() && [e.muscleGroup, e.instructions, e.tips, e.url, e.youtubeUrl].every(isText) && Array.isArray(e.defaultReps)) &&
    b.routines.every((r) => isNum(r?.id) && isText(r.name) && Array.isArray(r.exerciseIds)) &&
    b.workouts.every((w) => isNum(w?.id) && isNum(w.startedAt)) &&
    b.sets.every((s) => [s?.workoutId, s?.exerciseId, s?.weight, s?.reps, s?.at].every(isNum)) &&
    (b.workoutNotes ?? []).every((n) => [n?.workoutId, n?.exerciseId, n?.at].every(isNum) && isText(n.text)) &&
    b.settings.every((k) => isText(k?.key))
  );
}

export function parseBackup(text: string): BackupFile {
  let b: BackupFile;
  try {
    b = JSON.parse(text);
  } catch {
    throw new Error("This file isn't a Lift Tracker backup.");
  }
  const lists = ['exercises', 'routines', 'workouts', 'sets', 'photos', 'settings'] as const;
  if (b?.app !== 'lift-tracker' || lists.some((k) => !Array.isArray(b[k])) || !Array.isArray(b.workoutNotes ?? [])) throw new Error("This file isn't a Lift Tracker backup.");
  if (b.version > BACKUP_VERSION) throw new Error('This backup was made by a newer version of the app. Update the app first.');
  if (!isWhole(b)) throw new Error("This backup file is damaged, so it can't be restored. Nothing in the app was changed.");
  return b;
}

/**
 * Replaces everything in the app with the backup's contents. A backup without pictures keeps the
 * pictures already on the phone, reattaching exercise photos to exercises with the same name. With fromFile, there's already a saved
 * copy of it all: that file.
 */
export async function restoreBackup(b: BackupFile, { fromFile = false } = {}): Promise<void> {
  let photos: Photo[];
  let victory: VictoryPicture[];
  if (hasPictures(b)) {
    photos = b.photos.map((p) => ({ id: p.id, exerciseId: p.exerciseId, position: p.position, ...setOf(p), blob: base64ToBlob(p.data, p.type) }));
    victory = (b.victory ?? []).map((v) => ({ id: v.id, addedAt: v.addedAt, blob: base64ToBlob(v.data, v.type) }));
  } else {
    const [current, nowExercises] = await Promise.all([db.photos.toArray(), db.exercises.toArray()]);
    const nameById = new Map(nowExercises.map((e) => [e.id!, e.name.trim().toLowerCase()]));
    const idByName = new Map(b.exercises.map((e) => [e.name.trim().toLowerCase(), e.id!]));
    photos = current.flatMap((p) => {
      const id = idByName.get(nameById.get(p.exerciseId) ?? '');
      return id == null ? [] : [{ exerciseId: id, position: p.position, ...setOf(p), blob: p.blob }];
    });
    victory = await db.victory.toArray();
  }
  const keep = await Promise.all(['lastSavedCopy', 'picturesChangedAt', 'picturesSavedAt'].map(async (key) => ({ key, value: await getKV(key) })));
  await db.transaction('rw', [db.exercises, db.routines, db.workouts, db.sets, db.notes, db.photos, db.victory, db.kv], async () => {
    await Promise.all([db.exercises.clear(), db.routines.clear(), db.workouts.clear(), db.sets.clear(), db.notes.clear(), db.photos.clear(), db.victory.clear(), db.kv.clear()]);
    await db.exercises.bulkAdd(b.exercises);
    await db.routines.bulkAdd(b.routines);
    await db.workouts.bulkAdd(b.workouts);
    await db.sets.bulkAdd(b.sets);
    await db.notes.bulkAdd(b.workoutNotes ?? []);
    await db.photos.bulkAdd(photos);
    await db.victory.bulkAdd(victory);
    await db.kv.bulkAdd(b.settings.filter((k) => !LOCAL_ONLY_KEYS.has(k.key)));
    for (const k of keep) if (k.value != null) await db.kv.put(k);
  });
  if (!fromFile) return;
  await setKV('lastSavedCopy', Math.max((await lastSavedCopy()) ?? 0, Math.min(b.createdAt, Date.now())));
  if (hasPictures(b)) await picturesSaved();
}

export function backupBlob(b: BackupFile): Blob {
  return new Blob([JSON.stringify(b)], { type: DATA_FILE_TYPE });
}

/** The date part of "lift-tracker-backup-2026-12-15-2130.txt" */
export function fileStamp(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

/**
 * Saves a backup file to the phone (share sheet) or computer (download): without pictures, or a full
 * one with them. Pass an existing backup (e.g. an automatic one) to save that instead. Returns false
 * if cancelled.
 */
export async function saveBackupCopy(b?: BackupFile, { pictures = false } = {}): Promise<boolean> {
  const backup = b ?? (await createBackup({ pictures }));
  const kind = hasPictures(backup) ? 'full-backup' : 'backup';
  const result = await saveFile(backupBlob(backup), `lift-tracker-${kind}-${fileStamp(backup.createdAt)}${DATA_FILE_EXT}`);
  if (result === 'cancelled') return false;
  if (!b) {
    await setKV('lastSavedCopy', Date.now());
    if (pictures) await picturesSaved();
  }
  return true;
}

// ---------- Keeping track of whether pictures are saved somewhere ----------

/** Call when exercise photos or end-of-workout pictures are added or removed. */
export const picturesChanged = () => setKV('picturesChangedAt', Date.now());
/** Call when a picture pack or full backup has been saved. */
export const picturesSaved = () => setKV('picturesSavedAt', Date.now());

/** True when pictures were added or removed since the last picture pack or full backup. */
export async function picturesUnsaved(): Promise<boolean> {
  const [changed, saved] = await Promise.all([getKV<number>('picturesChangedAt'), getKV<number>('picturesSavedAt')]);
  if (!changed || (saved && saved >= changed)) return false;
  return (await db.photos.count()) + (await db.victory.count()) > 0;
}

export const lastSavedCopy = () => getKV<number>('lastSavedCopy');

// ---------- Automatic backups, kept inside the app ----------

export interface AutoBackup {
  id?: number;
  createdAt: number;
  reason: string;
  counts: BackupCounts;
  data: Blob;
}

class AutoBackupDB extends Dexie {
  backups!: EntityTable<AutoBackup, 'id'>;
  constructor() {
    super('lift-tracker-autobackups');
    this.version(1).stores({ backups: '++id, createdAt' });
  }
}

const autoDb = new AutoBackupDB();
const KEEP = 10;

/** Keeps the 10 most recent copies. Never throws: a failed backup must not interrupt a workout. */
export async function autoBackup(reason: string): Promise<void> {
  try {
    const b = await createBackup();
    if (b.exercises.length === 0) return;
    await autoDb.backups.add({ createdAt: b.createdAt, reason, counts: countBackup(b), data: backupBlob(b) });
    const old = await autoDb.backups.orderBy('createdAt').reverse().offset(KEEP).primaryKeys();
    await autoDb.backups.bulkDelete(old);
  } catch (err) {
    console.warn('Automatic backup failed', err);
  }
}

export function listAutoBackups(): Promise<AutoBackup[]> {
  return autoDb.backups.orderBy('createdAt').reverse().toArray();
}

export async function readAutoBackup(a: AutoBackup): Promise<BackupFile> {
  return parseBackup(await a.data.text());
}

export function deleteAutoBackups(): Promise<void> {
  return autoDb.delete();
}
