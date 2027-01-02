import { db } from './db.ts';
import { prefs } from './prefs.svelte.ts';
import type { Exercise, Routine, SetRow, SetValues, WorkoutNote } from './types.ts';
import { shownWeight } from './weight.ts';

export type Metric = 'weight' | 'reps' | 'seconds';

/** Charts weight, or seconds or reps for exercises that don't use weight (or never have). */
export function chartMetric(ex: Pick<Exercise, 'measure' | 'usesWeight'>, sessions: Session[], extra: SetValues[] = []): Metric {
  if (ex.usesWeight === false) return ex.measure;
  const weighted = sessions.some((s) => s.sets.some((x) => x.weight > 0)) || extra.some((x) => x.weight > 0);
  return weighted ? 'weight' : ex.measure;
}

export interface Session {
  workoutId: number;
  at: number;
  /** Empty when only a note was saved. */
  sets: SetValues[];
  note?: WorkoutNote;
}

/** Whether any of the exercise was done. Sets that are all 0 reps mean it wasn't. */
export const wasDone = (s: { sets: SetValues[] }) => s.sets.some((x) => x.reps > 0);

/** Every workout with sets or a note for this exercise, oldest first. */
export async function getSessions(exerciseId: number): Promise<Session[]> {
  const [rows, notes] = await Promise.all([
    db.sets.where('exerciseId').equals(exerciseId).toArray(),
    db.notes.where('exerciseId').equals(exerciseId).toArray(),
  ]);
  const noteOnly: Session[] = [];
  const noteBy = new Map(notes.map((n) => [n.workoutId, n]));
  for (const n of notes) if (!rows.some((r) => r.workoutId === n.workoutId)) noteOnly.push({ workoutId: n.workoutId, at: n.at, sets: [], note: n });
  const byWorkout = new Map<number, SetRow[]>();
  for (const r of rows) {
    const list = byWorkout.get(r.workoutId);
    if (list) list.push(r);
    else byWorkout.set(r.workoutId, [r]);
  }
  const done = [...byWorkout.entries()].map(([workoutId, rs]): Session => {
    rs.sort((a, b) => a.setNumber - b.setNumber);
    return {
      workoutId,
      at: Math.min(...rs.map((r) => r.at)),
      sets: rs.map((r) => ({ weight: r.weight, reps: r.reps })),
      note: noteBy.get(workoutId),
    };
  });
  return [...done, ...noteOnly].sort((a, b) => a.at - b.at);
}

export interface RoutineStatus {
  lastDone: number | null;
  unfinished: boolean;
}

/** When each routine was last done, counting workouts that weren't finished. */
export async function routineStatuses(routines: Routine[]): Promise<Map<number, RoutineStatus>> {
  const workouts = await db.workouts.where('routineId').aboveOrEqual(0).toArray();
  const latest = new Map<number, (typeof workouts)[number]>();
  for (const w of workouts) {
    const cur = latest.get(w.routineId!);
    if (!cur || w.startedAt > cur.startedAt) latest.set(w.routineId!, w);
  }
  const out = new Map<number, RoutineStatus>();
  for (const r of routines) {
    const w = latest.get(r.id!);
    if (w && w.startedAt > (r.importedLastDone ?? 0)) out.set(r.id!, { lastDone: w.startedAt, unfinished: !w.finished });
    else out.set(r.id!, { lastDone: r.importedLastDone, unfinished: false });
  }
  return out;
}

/** When each exercise was last done. */
export async function lastDoneByExercise(): Promise<Map<number, number>> {
  const m = new Map<number, number>();
  await db.sets.each((s) => {
    if (s.reps > 0 && s.at > (m.get(s.exerciseId) ?? 0)) m.set(s.exerciseId, s.at);
  });
  return m;
}

/**
 * How these sets compare with the time before: the heaviest weight, then the total reps or seconds, as
 * text such as "5 lb more, 3 fewer reps". null if either wasn't done.
 */
export function compareSets(measure: Exercise['measure'], sets: SetValues[], before: SetValues[]): { text: string; better: boolean } | null {
  const [now, then] = [sets, before].map((list) => list.filter((s) => s.reps > 0));
  if (!now.length || !then.length) return null;
  const top = (list: SetValues[]) => Math.max(...list.map((s) => shownWeight(s.weight)));
  const total = (list: SetValues[]) => list.reduce((n, s) => n + s.reps, 0);
  const round = (n: number) => Math.round(n * 100) / 100;
  const weight = round(top(now) - top(then));
  const count = round(total(now) - total(then));
  const n = Math.abs(count);
  const parts: string[] = [];
  if (weight) parts.push(`${Math.abs(weight)} ${prefs.weightUnit} ${weight > 0 ? 'more' : 'less'}`);
  if (count) parts.push(measure === 'seconds' ? `${n} s ${count > 0 ? 'longer' : 'shorter'}` : `${n} ${count > 0 ? 'more' : 'fewer'} ${n === 1 ? 'rep' : 'reps'}`);
  return parts.length ? { text: `${parts.join(', ')} than last time`, better: weight > 0 || (weight === 0 && count > 0) } : { text: 'Same as last time', better: false };
}

/**
 * A new personal best in these sets, compared with earlier workouts, as text such as
 * "17.5 lb", "17.5 lb × 14" (more reps at the heaviest weight) or "45 s". null if none, or if
 * there's no earlier workout to beat.
 */
export function newRecord(ex: Pick<Exercise, 'measure' | 'usesWeight'>, earlier: Session[], sets: SetValues[]): string | null {
  // A set of 0 reps wasn't done, whatever weight it says.
  const before = earlier.flatMap((s) => s.sets).filter((s) => s.reps > 0);
  sets = sets.filter((s) => s.reps > 0);
  if (before.length === 0 || sets.length === 0) return null;
  const num = (n: number) => String(Math.round(n * 10) / 10);
  const unit = ex.measure === 'seconds' ? ' s' : ' reps';
  if (chartMetric(ex, earlier, sets) === 'weight') {
    // Compared as shown, so a hidden rounding difference is never a new best.
    const weight = (s: SetValues) => shownWeight(s.weight);
    const top = Math.max(...before.map(weight));
    const now = Math.max(...sets.map(weight));
    if (now > top) return `${now} ${prefs.weightUnit}`;
    if (now === top && now > 0) {
      const repsBefore = Math.max(...before.filter((s) => weight(s) === top).map((s) => s.reps));
      const repsNow = Math.max(...sets.filter((s) => weight(s) === now).map((s) => s.reps));
      if (repsNow > repsBefore) return `${now} ${prefs.weightUnit} × ${num(repsNow)}`;
    }
    return null;
  }
  const top = Math.max(...before.map((s) => s.reps));
  const now = Math.max(...sets.map((s) => s.reps));
  return now > top ? `${num(now)}${unit}` : null;
}
