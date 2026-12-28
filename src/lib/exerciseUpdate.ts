// "Exercise update" files: changes to some exercises, and new ones, with their pictures. Unlike a
// backup, everything else in the app stays: history, routines, and any detail the file doesn't mention.
import { base64ToBlob, picturesChanged } from './backup.ts';
import { db } from './db.ts';
import { countHistory, deleteExercise } from './edit.ts';
import type { PackPicture } from './pictures.ts';
import type { Exercise, Photo } from './types.ts';

export interface ExerciseChange {
  /** The exercise to change, by name. */
  name: string;
  /** Only the details that change. */
  set: Partial<Omit<Exercise, 'id' | 'name'>>;
  /** Add it if the app has no exercise with this name. Without this, a missing one is skipped. */
  create?: boolean;
  /** Delete it. One with history is hidden instead, so the history stays. */
  remove?: boolean;
  /** The exercise's new pictures. Missing means its pictures don't change. */
  photos?: PackPicture[];
}

export interface ExerciseUpdate {
  app: 'lift-tracker';
  kind: 'exercise-update';
  version: 1;
  exercises: ExerciseChange[];
}

export interface UpdatePlan {
  add: ExerciseChange[];
  update: { id: number; change: ExerciseChange }[];
  /** Exercises the file hides that aren't hidden now. */
  hide: string[];
  /** Exercises the file deletes. */
  remove: { id: number; name: string }[];
  missing: string[];
  /** Pictures now in the app that the file has new ones for. */
  oldPictures: number;
  newPictures: number;
}

export interface UpdateResult {
  added: number;
  updated: number;
  removed: number;
  pictures: number;
}

const FIELDS = new Set(['muscleGroup', 'measure', 'defaultReps', 'instructions', 'tips', 'url', 'youtubeUrl', 'notes', 'furtherReading', 'hidden', 'usesWeight', 'primaryMuscles', 'secondaryMuscles']);
const lower = (s: string) => s.trim().toLowerCase();

export function parseExerciseUpdate(text: string): ExerciseUpdate {
  let u: ExerciseUpdate | undefined;
  try {
    u = JSON.parse(text);
  } catch {
    // Reported below.
  }
  const ok =
    u?.app === 'lift-tracker' &&
    u.kind === 'exercise-update' &&
    Array.isArray(u.exercises) &&
    u.exercises.every((e) => typeof e?.name === 'string' && e.name.trim() && e.set && Object.keys(e.set).every((k) => FIELDS.has(k)));
  if (!ok) throw new Error("This file isn't a Lift Tracker exercise update.");
  if (u!.version > 1) throw new Error('This file was made for a newer version of the app. Update the app first.');
  return u!;
}

export async function planUpdate(u: ExerciseUpdate): Promise<UpdatePlan> {
  const byName = new Map((await db.exercises.toArray()).map((e) => [lower(e.name), e]));
  const plan: UpdatePlan = { add: [], update: [], hide: [], remove: [], missing: [], oldPictures: 0, newPictures: 0 };
  for (const change of u.exercises) {
    const cur = byName.get(lower(change.name));
    if (change.remove) {
      if (!cur) continue;
      if ((await countHistory(cur.id!)) === 0) plan.remove.push({ id: cur.id!, name: cur.name });
      else if (!cur.hidden) {
        plan.hide.push(cur.name);
        plan.update.push({ id: cur.id!, change: { name: cur.name, set: { hidden: true } } });
      }
      continue;
    }
    if (!cur && !change.create) {
      plan.missing.push(change.name);
      continue;
    }
    if (cur) {
      plan.update.push({ id: cur.id!, change });
      if (change.set.hidden && !cur.hidden) plan.hide.push(cur.name);
      if (change.photos) plan.oldPictures += await db.photos.where('exerciseId').equals(cur.id!).count();
    } else {
      plan.add.push(change);
    }
    plan.newPictures += change.photos?.length ?? 0;
  }
  return plan;
}

/** With replacePictures off, new pictures go after the ones already there. */
export async function applyUpdate(plan: UpdatePlan, { replacePictures }: { replacePictures: boolean }): Promise<UpdateResult> {
  await db.transaction('rw', [db.exercises, db.photos], async () => {
    const addPhotos = async (exerciseId: number, photos: PackPicture[] | undefined, first: number) => {
      if (photos?.length) await db.photos.bulkAdd(photos.map((p, i) => ({ exerciseId, position: first + i, blob: base64ToBlob(p.data, p.type) })) as Photo[]);
    };
    for (const { id, change } of plan.update) {
      await db.exercises.update(id, change.set);
      if (!change.photos) continue;
      const now = await db.photos.where('exerciseId').equals(id).toArray();
      if (replacePictures) await db.photos.bulkDelete(now.map((p) => p.id!));
      await addPhotos(id, change.photos, replacePictures ? 0 : Math.max(-1, ...now.map((p) => p.position)) + 1);
    }
    for (const { name, set, photos } of plan.add) {
      const blank = { muscleGroup: 'Other', measure: 'reps', defaultReps: [12, 12, 12], instructions: '', tips: '', url: '', youtubeUrl: '', notes: '', hidden: false } as const;
      const id = (await db.exercises.add({ ...blank, defaultReps: [...blank.defaultReps], ...set, name: name.trim() })) as number;
      await addPhotos(id, photos, 0);
    }
  });
  for (const { id } of plan.remove) await deleteExercise(id);
  if (plan.newPictures) await picturesChanged();
  return { added: plan.add.length, updated: plan.update.length, removed: plan.remove.length, pictures: plan.newPictures };
}
