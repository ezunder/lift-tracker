// "Exercise update" files: changes to some exercises, and new ones, with their pictures. Unlike a
// backup, everything else in the app stays: history, routines, and any detail the file doesn't mention.
import { base64ToBlob } from './backup.ts';
import { db } from './db.ts';
import { parseMuscles } from './muscles.ts';
import { countHistory, deleteExercise } from './edit.ts';
import { addNewVictory, type PackPicture } from './pictures.ts';
import { setOf, type InSet } from './photoSets.ts';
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
  photos?: (PackPicture & InSet)[];
}

export interface ExerciseUpdate {
  app: 'lift-tracker';
  kind: 'exercise-update';
  /** 2 has pictures in male and female sets, which older versions of the app would show all together. */
  version: 1 | 2;
  exercises: ExerciseChange[];
  /** End-of-workout pictures to add to the ones in the app. */
  victory?: PackPicture[];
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
  victory: PackPicture[];
}

export interface UpdateResult {
  added: number;
  updated: number;
  removed: number;
  pictures: number;
  victory: number;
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
    u.exercises.every((e) => typeof e?.name === 'string' && e.name.trim() && e.set && Object.keys(e.set).every((k) => FIELDS.has(k))) &&
    (u.victory === undefined || (Array.isArray(u.victory) && u.victory.every((p) => typeof p?.type === 'string' && typeof p.data === 'string')));
  if (!ok) throw new Error("This file isn't a Lift Tracker exercise update.");
  if (u!.version > 2) throw new Error('This file was made for a newer version of the app. Update the app first.');
  return u!;
}

const TEXT = ['muscleGroup', 'instructions', 'tips', 'url', 'youtubeUrl', 'notes', 'furtherReading'] as const;

/**
 * Reads an AI tool's answer, which may have words or a code block around the JSON. Its details are
 * checked one by one, since AI tools make mistakes, and it can only add or change exercises' text.
 */
export function parsePasted(text: string): ExerciseUpdate {
  const from = text.indexOf('{');
  const to = text.lastIndexOf('}');
  let raw: { exercises?: unknown } | undefined;
  try {
    raw = JSON.parse(text.slice(from, to + 1));
  } catch {
    throw new Error("The app couldn't read that. Copy the AI's whole answer, or ask it to “reply with only valid JSON in the format I gave you”.");
  }
  if (!Array.isArray(raw?.exercises) || raw.exercises.length === 0) throw new Error("There are no exercises in that answer. Check that the AI tool got the app's instructions.");
  const seen = new Set<string>();
  const exercises = raw.exercises.map((e): ExerciseChange => {
    const name = typeof e?.name === 'string' ? e.name.trim().replace(/\s+/g, ' ') : '';
    if (!name) throw new Error('One of the exercises has no name.');
    if (seen.has(lower(name))) throw new Error(`"${name}" is in the answer twice.`);
    seen.add(lower(name));
    const bad = (what: string) => new Error(`In "${name}", ${what}. Ask the AI tool to fix it, then paste its new answer.`);
    const given = (e.set ?? {}) as Record<string, unknown>;
    const set: ExerciseChange['set'] = {};
    for (const k of TEXT) {
      const v = given[k];
      // Blank means the page didn't say, so an exercise already in the app keeps what it has.
      if (v == null || v === '') continue;
      if (typeof v !== 'string') throw bad(`"${k}" should be text`);
      if (v.trim()) set[k] = v.trim();
    }
    if (set.youtubeUrl && !/^https:\/\/\S+$/i.test(set.youtubeUrl)) throw bad('the YouTube link should start with https://');
    if (given.measure != null) {
      if (given.measure !== 'reps' && given.measure !== 'seconds') throw bad('"measure" should be reps or seconds');
      set.measure = given.measure;
    }
    if (given.usesWeight != null) {
      if (typeof given.usesWeight !== 'boolean') throw bad('"usesWeight" should be true or false');
      set.usesWeight = given.usesWeight;
    }
    if (given.defaultReps != null) {
      const reps = given.defaultReps;
      if (!Array.isArray(reps) || reps.length > 20 || !reps.every((n) => Number.isInteger(n) && n > 0)) throw bad('"defaultReps" should be a list of whole numbers');
      if (reps.length) set.defaultReps = reps;
    }
    for (const k of ['primaryMuscles', 'secondaryMuscles'] as const) {
      if (given[k] == null) continue;
      if (!Array.isArray(given[k])) throw bad(`"${k}" should be a list`);
      const { muscles, unknown } = parseMuscles(given[k].join(','));
      if (unknown.length) throw bad(`the app doesn't know the muscle "${unknown[0]}"`);
      if (muscles.length) set[k] = muscles;
    }
    return { name, set, create: true };
  });
  return { app: 'lift-tracker', kind: 'exercise-update', version: 1, exercises };
}

export async function planUpdate(u: ExerciseUpdate): Promise<UpdatePlan> {
  const byName = new Map((await db.exercises.toArray()).map((e) => [lower(e.name), e]));
  const plan: UpdatePlan = { add: [], update: [], hide: [], remove: [], missing: [], oldPictures: 0, newPictures: 0, victory: u.victory ?? [] };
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

/** What an exercise has where the file doesn't say. */
export const blankExercise = (): Omit<Exercise, 'id' | 'name'> => ({ muscleGroup: 'Other', measure: 'reps', defaultReps: [12, 12, 12], instructions: '', tips: '', url: '', youtubeUrl: '', notes: '', hidden: false });

/** With replacePictures off, new pictures go after the ones already there. */
export async function applyUpdate(plan: UpdatePlan, { replacePictures }: { replacePictures: boolean }): Promise<UpdateResult> {
  await db.transaction('rw', [db.exercises, db.photos], async () => {
    const addPhotos = async (exerciseId: number, photos: ExerciseChange['photos'], first: number) => {
      if (photos?.length) await db.photos.bulkAdd(photos.map((p, i) => ({ exerciseId, position: first + i, ...setOf(p), blob: base64ToBlob(p.data, p.type) })) as Photo[]);
    };
    for (const { id, change } of plan.update) {
      await db.exercises.update(id, change.set);
      if (!change.photos) continue;
      const now = await db.photos.where('exerciseId').equals(id).toArray();
      if (replacePictures) await db.photos.bulkDelete(now.map((p) => p.id!));
      await addPhotos(id, change.photos, replacePictures ? 0 : Math.max(-1, ...now.map((p) => p.position)) + 1);
    }
    for (const { name, set, photos } of plan.add) {
      const id = (await db.exercises.add({ ...blankExercise(), ...set, name: name.trim() })) as number;
      await addPhotos(id, photos, 0);
    }
  });
  for (const { id } of plan.remove) await deleteExercise(id);
  const victory = await addNewVictory(plan.victory);
  // No picturesChanged() here: the file itself is a saved copy of its pictures, so there's no need for a reminder.
  return { added: plan.add.length, updated: plan.update.length, removed: plan.remove.length, pictures: plan.newPictures, victory };
}
