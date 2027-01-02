import { db, delKV, getKV, setKV } from './db.ts';
import { dropIfEmpty, findNote, putNote } from './notes.ts';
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
  /** What was done the time before, to compare with. Missing the first time. */
  before?: SetValues[];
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
  /** Earlier notes the user chose to keep in this workout, so it stops asking about them. */
  keptNotes?: number[];
  updatedAt: number;
}

const DRAFT_KEY = 'draft';

export const loadDraft = () => getKV<Draft>(DRAFT_KEY);
export const saveDraft = (d: Draft) => setKV(DRAFT_KEY, { ...d, updatedAt: Date.now() });
// Saving sets or a note also saves the draft in the same step. If the phone closes the app partway,
// neither is saved, so an exercise can't end up logged twice or lost.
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

/** The draft's workout ID, creating the workout on first use. */
async function ensureWorkout(d: Draft): Promise<number> {
  // The workout may have been deleted from History while this one was in progress.
  if (d.workoutId != null && (await db.workouts.get(d.workoutId))) return d.workoutId;
  return (await db.workouts.add({
    routineId: d.routineId,
    startedAt: d.startedAt,
    endedAt: null,
    finished: false,
  })) as number;
}

/**
 * Saves the note for an exercise in this workout right away, before its sets, so it's kept even if
 * the exercise is skipped or the workout discarded. Empty text deletes it. Returns the workout ID to
 * keep using: null if nothing is left in the workout, so it was removed.
 */
export async function saveTodayNote(d: Draft, exerciseId: number, text: string): Promise<number | null> {
  return db.transaction('rw', db.workouts, db.sets, db.notes, db.kv, async () => {
    const workoutId = await ensureWorkout(d);
    const old = await findNote(workoutId, exerciseId);
    await putNote(workoutId, exerciseId, { text, remind: old?.remind ?? true, at: Date.now() });
    const left = (await dropIfEmpty(workoutId)) ? null : workoutId;
    await saveDraft({ ...d, workoutId: left });
    return left;
  });
}

/**
 * Saves one exercise's sets, and `next`: the draft as it is after this exercise. If that was the last
 * one, the workout is marked finished instead. Returns the workout ID.
 */
export async function logSets(d: Draft, exerciseId: number, sets: SetValues[], next: Draft): Promise<number> {
  return db.transaction('rw', db.workouts, db.sets, db.kv, async () => {
    const workoutId = await ensureWorkout(d);
    const at = Date.now();
    await db.sets.bulkAdd(
      sets.map((s, i) => ({ workoutId, exerciseId, setNumber: i + 1, weight: s.weight, reps: s.reps, at })) as SetRow[],
    );
    if (next.index < next.queue.length) await saveDraft({ ...next, workoutId });
    else {
      await closeWorkout(workoutId, true);
      await clearDraft();
    }
    return workoutId;
  });
}

export async function closeWorkout(workoutId: number | null, finished: boolean): Promise<void> {
  if (workoutId != null) await db.workouts.update(workoutId, { endedAt: Date.now(), finished });
}

/**
 * Takes back the sets most recently saved for an exercise in this workout, to edit them again.
 * `prev` is the draft as it is once they're taken back. Returns the workout ID to keep using: null if
 * that left the workout empty, so it was removed.
 */
export async function unlogSets(prev: Draft, exerciseId: number): Promise<number | null> {
  return db.transaction('rw', db.workouts, db.sets, db.notes, db.kv, async () => {
    let workoutId = prev.workoutId;
    if (workoutId != null) {
      const mine = (await db.sets.where('workoutId').equals(workoutId).toArray()).filter((s) => s.exerciseId === exerciseId);
      const lastAt = Math.max(...mine.map((s) => s.at));
      await db.sets.bulkDelete(mine.filter((s) => s.at === lastAt).map((s) => s.id!));
      if (mine.length > 0 && (await dropIfEmpty(workoutId))) workoutId = null;
    }
    await saveDraft({ ...prev, workoutId });
    return workoutId;
  });
}
