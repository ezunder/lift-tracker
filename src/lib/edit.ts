// Changes made from the Exercises, Routines and History screens.
// Callers must pass plain objects (use $state.snapshot), because the database can't store Svelte state proxies.
import { picturesChanged } from './backup.ts';
import { db } from './db.ts';
import type { Exercise, Photo, Routine, SetRow, SetValues, Workout } from './types.ts';
import { suggestMuscles } from './muscles.ts';

// ---------- Exercises and photos ----------

export interface PhotoItem {
  id?: number;
  blob: Blob;
}

export async function getPhotos(exerciseId: number): Promise<Photo[]> {
  const list = await db.photos.where('exerciseId').equals(exerciseId).toArray();
  return list.sort((a, b) => a.position - b.position);
}

export function countHistory(exerciseId: number): Promise<number> {
  return db.sets.where('exerciseId').equals(exerciseId).count();
}

/** Adds or updates an exercise and makes its photos match the given list. Returns the exercise ID. */
export async function saveExercise(ex: Exercise, photos: PhotoItem[]): Promise<number> {
  let photosChanged = false;
  const id = await db.transaction('rw', db.exercises, db.photos, async () => {
    let id: number;
    if (ex.id != null) {
      await db.exercises.put(ex);
      id = ex.id;
    } else {
      id = (await db.exercises.add(ex)) as number;
    }
    const existing = (await db.photos.where('exerciseId').equals(id).primaryKeys()) as number[];
    const keep = new Set(photos.filter((p) => p.id != null).map((p) => p.id));
    const removed = existing.filter((k) => !keep.has(k));
    await db.photos.bulkDelete(removed);
    for (const [position, p] of photos.entries()) {
      if (p.id != null) await db.photos.update(p.id, { position });
      else await db.photos.add({ exerciseId: id, position, blob: p.blob } as Photo);
    }
    photosChanged = removed.length > 0 || photos.some((p) => p.id == null);
    return id;
  });
  if (photosChanged) await picturesChanged();
  return id;
}

/** Only for exercises with no history; ones with history are hidden instead. */
export async function deleteExercise(id: number): Promise<void> {
  await db.transaction('rw', [db.exercises, db.photos, db.routines, db.sets], async () => {
    if ((await db.sets.where('exerciseId').equals(id).count()) > 0) {
      throw new Error('This exercise has history, so it can only be hidden.');
    }
    await db.photos.where('exerciseId').equals(id).delete();
    await db.routines.toCollection().modify((r) => {
      r.exerciseIds = r.exerciseIds.filter((x) => x !== id);
    });
    await db.exercises.delete(id);
  });
}

export async function setHidden(id: number, hidden: boolean): Promise<void> {
  await db.exercises.update(id, { hidden });
}

// ---------- Routines ----------

export async function saveRoutine(r: Routine): Promise<number> {
  if (r.id != null) {
    await db.routines.put(r);
    return r.id;
  }
  const lastOne = await db.routines.orderBy('position').last();
  return (await db.routines.add({ ...r, position: (lastOne?.position ?? -1) + 1 })) as number;
}

export const isOnHome = (r: Routine) => r.onHome !== false;

export async function setOnHome(id: number, onHome: boolean): Promise<void> {
  await db.routines.update(id, { onHome });
}

/** Past workouts from this routine stay in History. */
export async function deleteRoutine(id: number): Promise<void> {
  await db.routines.delete(id);
}

/** Saves the routines in the given order. */
export async function saveRoutineOrder(ordered: Routine[]): Promise<void> {
  await db.routines.bulkPut(ordered.map((r, position) => ({ ...r, position })));
}

// ---------- History ----------

export interface Entry {
  exerciseId: number;
  at: number;
  sets: SetValues[];
}

export interface WorkoutWithEntries {
  workout: Workout;
  entries: Entry[];
}

/** All workouts, newest first, each with its exercises in the order they were done. */
export async function loadWorkouts(): Promise<WorkoutWithEntries[]> {
  const [workouts, sets] = await Promise.all([db.workouts.orderBy('startedAt').reverse().toArray(), db.sets.toArray()]);
  const byWorkout = new Map<number, SetRow[]>();
  for (const s of sets) {
    const list = byWorkout.get(s.workoutId);
    if (list) list.push(s);
    else byWorkout.set(s.workoutId, [s]);
  }
  const out: WorkoutWithEntries[] = [];
  for (const workout of workouts) {
    const rows = (byWorkout.get(workout.id!) ?? []).sort((a, b) => a.at - b.at || a.setNumber - b.setNumber);
    const entries = new Map<number, Entry>();
    for (const r of rows) {
      let e = entries.get(r.exerciseId);
      if (!e) entries.set(r.exerciseId, (e = { exerciseId: r.exerciseId, at: r.at, sets: [] }));
      e.sets.push({ weight: r.weight, reps: r.reps });
    }
    if (entries.size > 0) out.push({ workout, entries: [...entries.values()] });
  }
  return out;
}

/**
 * Replaces one exercise's sets in one workout. With no sets left the entry is removed,
 * and so is the workout if nothing else was logged in it.
 */
export async function saveEntry(workoutId: number, exerciseId: number, sets: SetValues[]): Promise<void> {
  await db.transaction('rw', db.workouts, db.sets, async () => {
    const inWorkout = await db.sets.where('workoutId').equals(workoutId).toArray();
    const old = inWorkout.filter((s) => s.exerciseId === exerciseId);
    const at = old.length ? Math.min(...old.map((s) => s.at)) : Date.now();
    await db.sets.bulkDelete(old.map((s) => s.id!));
    if (sets.length > 0) {
      await db.sets.bulkAdd(sets.map((s, i) => ({ workoutId, exerciseId, setNumber: i + 1, weight: s.weight, reps: s.reps, at })) as SetRow[]);
    } else if (inWorkout.length === old.length) {
      await db.workouts.delete(workoutId);
    }
  });
}

/** Gives exercises without muscles a starting set: known by name, else guessed from the muscle group. */
export async function fillMuscles(): Promise<void> {
  const unset = (await db.exercises.toArray()).filter((e) => e.primaryMuscles === undefined || e.secondaryMuscles === undefined);
  if (unset.length === 0) return;
  await db.transaction('rw', db.exercises, async () => {
    for (const ex of unset) {
      const s = suggestMuscles(ex.name, ex.muscleGroup);
      await db.exercises.update(ex.id!, { primaryMuscles: ex.primaryMuscles ?? s.primaryMuscles, secondaryMuscles: ex.secondaryMuscles ?? s.secondaryMuscles });
    }
  });
}

/**
 * Decides "uses weight" for exercises that don't say yet (from older data or a spreadsheet without
 * the column): off if the exercise has history and every set's weight is 0, otherwise on.
 */
export async function fillUsesWeight(): Promise<void> {
  const undecided = (await db.exercises.toArray()).filter((e) => e.usesWeight === undefined);
  if (undecided.length === 0) return;
  const logged = new Set<number>();
  const weighted = new Set<number>();
  await db.sets.each((s) => {
    logged.add(s.exerciseId);
    if (s.weight > 0) weighted.add(s.exerciseId);
  });
  await db.transaction('rw', db.exercises, async () => {
    for (const ex of undecided) await db.exercises.update(ex.id!, { usesWeight: !logged.has(ex.id!) || weighted.has(ex.id!) });
  });
}
