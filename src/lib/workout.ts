import { db, delKV, getKV, setKV } from './db.ts';
import type { Session } from './history.ts';
import type { Exercise, Measure, SetRow, SetValues } from './types.ts';

export interface SetDraft extends SetValues {
  /** Set directly by the user, so changes to earlier sets don't carry down to it. */
  manual: boolean;
}

export interface LogEntry {
  exerciseId: number;
  name: string;
  measure: Measure;
  sets: SetValues[];
  /** A new personal best set in this workout, e.g. "17.5 lb". */
  record?: string | null;
}

/** The workout in progress, saved after every change so nothing is lost. */
export interface Draft {
  routineId: number | null;
  title: string;
  queue: number[];
  index: number;
  workoutId: number | null;
  startedAt: number;
  /** Sets on screen for the current exercise; null until filled in. */
  sets: SetDraft[] | null;
  log: LogEntry[];
  updatedAt: number;
}

const DRAFT_KEY = 'draft';

export const loadDraft = () => getKV<Draft>(DRAFT_KEY);
export const saveDraft = (d: Draft) => setKV(DRAFT_KEY, { ...d, updatedAt: Date.now() });
export const clearDraft = () => delKV(DRAFT_KEY);

export function newDraft(routineId: number | null, title: string, queue: number[]): Draft {
  const now = Date.now();
  return { routineId, title, queue, index: 0, workoutId: null, startedAt: now, sets: null, log: [], updatedAt: now };
}

/** Starts from last time's sets, or the exercise's default reps. */
export function prefill(ex: Exercise, last: Session | undefined): SetDraft[] {
  const base: SetValues[] = last?.sets.length
    ? last.sets
    : (ex.defaultReps.length ? ex.defaultReps : [10, 10, 10]).map((reps) => ({ weight: 0, reps }));
  return base.map((s, i) => ({ weight: s.weight, reps: s.reps, manual: i > 0 && s.weight !== base[0].weight }));
}

/** Saves one exercise's sets, creating the workout on first use. Returns the workout ID. */
export async function logSets(d: Draft, exerciseId: number, sets: SetValues[]): Promise<number> {
  return db.transaction('rw', db.workouts, db.sets, async () => {
    let workoutId = d.workoutId;
    // The workout may have been deleted from History while this one was in progress.
    if (workoutId != null && !(await db.workouts.get(workoutId))) workoutId = null;
    if (workoutId == null) {
      workoutId = (await db.workouts.add({
        routineId: d.routineId,
        startedAt: d.startedAt,
        endedAt: null,
        finished: false,
      })) as number;
    }
    const at = Date.now();
    await db.sets.bulkAdd(
      sets.map((s, i) => ({ workoutId: workoutId!, exerciseId, setNumber: i + 1, weight: s.weight, reps: s.reps, at })) as SetRow[],
    );
    return workoutId;
  });
}

export async function closeWorkout(workoutId: number | null, finished: boolean): Promise<void> {
  if (workoutId != null) await db.workouts.update(workoutId, { endedAt: Date.now(), finished });
}

/**
 * Takes back the sets most recently saved for an exercise in this workout, to edit them again.
 * Returns the workout ID to keep using: null if that left the workout empty, so it was removed.
 */
export async function unlogSets(workoutId: number | null, exerciseId: number): Promise<number | null> {
  if (workoutId == null) return null;
  return db.transaction('rw', db.workouts, db.sets, async () => {
    const inWorkout = await db.sets.where('workoutId').equals(workoutId).toArray();
    const mine = inWorkout.filter((s) => s.exerciseId === exerciseId);
    if (mine.length === 0) return workoutId;
    const lastAt = Math.max(...mine.map((s) => s.at));
    const drop = mine.filter((s) => s.at === lastAt);
    await db.sets.bulkDelete(drop.map((s) => s.id!));
    if (drop.length === inWorkout.length) {
      await db.workouts.delete(workoutId);
      return null;
    }
    return workoutId;
  });
}
