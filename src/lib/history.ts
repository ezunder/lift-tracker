import { db } from './db.ts';
import type { Exercise, Routine, SetRow, SetValues } from './types.ts';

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
  sets: SetValues[];
}

/** Every workout that included this exercise, oldest first. */
export async function getSessions(exerciseId: number): Promise<Session[]> {
  const rows = await db.sets.where('exerciseId').equals(exerciseId).toArray();
  const byWorkout = new Map<number, SetRow[]>();
  for (const r of rows) {
    const list = byWorkout.get(r.workoutId);
    if (list) list.push(r);
    else byWorkout.set(r.workoutId, [r]);
  }
  return [...byWorkout.entries()]
    .map(([workoutId, rs]) => {
      rs.sort((a, b) => a.setNumber - b.setNumber);
      return {
        workoutId,
        at: Math.min(...rs.map((r) => r.at)),
        sets: rs.map((r) => ({ weight: r.weight, reps: r.reps })),
      };
    })
    .sort((a, b) => a.at - b.at);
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
    if (s.at > (m.get(s.exerciseId) ?? 0)) m.set(s.exerciseId, s.at);
  });
  return m;
}

/**
 * A new personal best in these sets, compared with earlier workouts, as text such as
 * "17.5 lb", "17.5 lb × 14" (more reps at the heaviest weight) or "45 s". null if none, or if
 * there's no earlier workout to beat.
 */
export function newRecord(ex: Pick<Exercise, 'measure' | 'usesWeight'>, earlier: Session[], sets: SetValues[]): string | null {
  const before = earlier.flatMap((s) => s.sets);
  if (before.length === 0 || sets.length === 0) return null;
  const num = (n: number) => String(Math.round(n * 10) / 10);
  const unit = ex.measure === 'seconds' ? ' s' : ' reps';
  if (chartMetric(ex, earlier, sets) === 'weight') {
    const top = Math.max(...before.map((s) => s.weight));
    const now = Math.max(...sets.map((s) => s.weight));
    if (now > top) return `${num(now)} lb`;
    if (now === top && now > 0) {
      const repsBefore = Math.max(...before.filter((s) => s.weight === top).map((s) => s.reps));
      const repsNow = Math.max(...sets.filter((s) => s.weight === now).map((s) => s.reps));
      if (repsNow > repsBefore) return `${num(now)} lb × ${num(repsNow)}`;
    }
    return null;
  }
  const top = Math.max(...before.map((s) => s.reps));
  const now = Math.max(...sets.map((s) => s.reps));
  return now > top ? `${num(now)}${unit}` : null;
}
