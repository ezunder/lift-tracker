// Brings a spreadsheet's contents into the app: into an empty app the first time,
// or into existing data, adding what's new and skipping history that's already there.
import { db } from './db.ts';
import type { ParsedBook, ParsedLog, ParsedRoutine } from './importSheet.ts';
import type { Exercise, Routine, SetRow, WorkoutNote } from './types.ts';

export interface MergePlan {
  parsed: ParsedBook;
  exercises: { add: Omit<Exercise, 'id'>[]; update: Exercise[]; unchanged: number };
  routines: { add: ParsedRoutine[]; update: (ParsedRoutine & { id: number })[]; unchanged: number };
  logs: { add: ParsedLog[]; addSets: number; addNotes: number; duplicates: number };
}

export interface ImportResult {
  exercisesAdded: number;
  exercisesUpdated: number;
  routinesAdded: number;
  routinesUpdated: number;
  workouts: number;
  sets: number;
}

/** Old log entries this close together are grouped into one workout. */
const WORKOUT_GAP_MS = 2 * 60 * 60 * 1000;

const lower = (s: string) => s.trim().toLowerCase();
const logKey = (exercise: string, at: number) => `${lower(exercise)}|${Math.round(at / 1000)}`;

const FIELDS = ['name', 'muscleGroup', 'measure', 'defaultReps', 'instructions', 'tips', 'url', 'youtubeUrl', 'notes', 'furtherReading', 'hidden', 'usesWeight', 'primaryMuscles', 'secondaryMuscles'] as const;

export async function planMerge(parsed: ParsedBook): Promise<MergePlan> {
  const [exercises, routines, sets, notes] = await Promise.all([db.exercises.toArray(), db.routines.toArray(), db.sets.toArray(), db.notes.toArray()]);
  const exByName = new Map(exercises.map((e) => [lower(e.name), e]));
  const nameById = new Map(exercises.map((e) => [e.id!, e.name]));

  const plan: MergePlan = {
    parsed,
    exercises: { add: [], update: [], unchanged: 0 },
    routines: { add: [], update: [], unchanged: 0 },
    logs: { add: [], addSets: 0, addNotes: 0, duplicates: 0 },
  };

  for (const e of parsed.exercises) {
    const cur = exByName.get(lower(e.name));
    if (!cur) {
      plan.exercises.add.push(e);
      continue;
    }
    const merged: Exercise = { ...e, id: cur.id, notes: parsed.hasNotesColumn ? e.notes : cur.notes, hidden: parsed.hasHiddenColumn ? e.hidden : cur.hidden, usesWeight: e.usesWeight ?? cur.usesWeight,
      // Blank in the file and never set in the app is the same thing, not a change.
      furtherReading: e.furtherReading === undefined || (!e.furtherReading && !cur.furtherReading) ? cur.furtherReading : e.furtherReading,
      primaryMuscles: e.primaryMuscles ?? cur.primaryMuscles,
      secondaryMuscles: e.secondaryMuscles ?? cur.secondaryMuscles,
    };
    const changed = FIELDS.some((f) => JSON.stringify(merged[f]) !== JSON.stringify(cur[f]));
    if (changed) plan.exercises.update.push(merged);
    else plan.exercises.unchanged++;
  }

  const rtByName = new Map(routines.map((r) => [lower(r.name), r]));
  for (const r of parsed.routines) {
    const cur = rtByName.get(lower(r.name));
    if (!cur) {
      plan.routines.add.push(r);
      continue;
    }
    const curNames = cur.exerciseIds.map((id) => lower(nameById.get(id) ?? ''));
    const same = curNames.length === r.exerciseNames.length && curNames.every((n, i) => n === lower(r.exerciseNames[i]));
    if (same && cur.name === r.name) plan.routines.unchanged++;
    else plan.routines.update.push({ ...r, id: cur.id! });
  }

  const existing = new Set([...sets, ...notes].map((s) => logKey(nameById.get(s.exerciseId) ?? '', s.at)));
  for (const log of parsed.logs) {
    if (existing.has(logKey(log.exercise, log.at))) {
      plan.logs.duplicates++;
      continue;
    }
    existing.add(logKey(log.exercise, log.at));
    plan.logs.add.push(log);
    plan.logs.addSets += log.sets.length;
    if (log.note) plan.logs.addNotes++;
  }

  return plan;
}

export async function applyMerge(plan: MergePlan): Promise<ImportResult> {
  return db.transaction('rw', [db.exercises, db.routines, db.workouts, db.sets, db.notes], async () => {
    if (plan.exercises.add.length) await db.exercises.bulkAdd(plan.exercises.add as Exercise[]);
    if (plan.exercises.update.length) await db.exercises.bulkPut(plan.exercises.update);
    const idByName = new Map((await db.exercises.toArray()).map((e) => [lower(e.name), e.id!]));
    const ids = (names: string[]) => names.map((n) => idByName.get(lower(n))).filter((id): id is number => id != null);

    const current = await db.routines.toArray();
    let position = Math.max(-1, ...current.map((r) => r.position));
    for (const r of plan.routines.add) {
      await db.routines.add({ name: r.name, position: ++position, exerciseIds: ids(r.exerciseNames), importedLastDone: r.lastDone } as Routine);
    }
    for (const r of plan.routines.update) {
      const cur = current.find((c) => c.id === r.id)!;
      const lastDone = Math.max(cur.importedLastDone ?? 0, r.lastDone ?? 0) || null;
      await db.routines.put({ ...cur, name: r.name, exerciseIds: ids(r.exerciseNames), importedLastDone: lastDone });
    }
    const routineIdByName = new Map((await db.routines.toArray()).map((r) => [lower(r.name), r.id!]));

    const logs = [...plan.logs.add].sort((a, b) => a.at - b.at);
    const groups: ParsedLog[][] = [];
    for (const log of logs) {
      const g = groups.at(-1);
      if (g && log.at - g[g.length - 1].at <= WORKOUT_GAP_MS) g.push(log);
      else groups.push([log]);
    }
    const rows: Omit<SetRow, 'id'>[] = [];
    const notes: Omit<WorkoutNote, 'id'>[] = [];
    for (const g of groups) {
      const routine = g.find((l) => l.routine)?.routine;
      const workoutId = (await db.workouts.add({
        routineId: routine ? (routineIdByName.get(lower(routine)) ?? null) : null,
        startedAt: g[0].at,
        endedAt: g[g.length - 1].at,
        finished: true,
      })) as number;
      for (const log of g) {
        const exerciseId = idByName.get(lower(log.exercise));
        if (exerciseId == null) continue;
        log.sets.forEach((s, i) => rows.push({ workoutId, exerciseId, setNumber: i + 1, weight: s.weight, reps: s.reps, at: log.at }));
        // The same exercise twice in one workout shares one note.
        const mine = log.note ? notes.find((n) => n.workoutId === workoutId && n.exerciseId === exerciseId) : undefined;
        if (mine) mine.text += `\n${log.note}`;
        else if (log.note) notes.push({ workoutId, exerciseId, text: log.note, remind: log.remind ?? false, at: log.at });
      }
    }
    if (notes.length) await db.notes.bulkAdd(notes as WorkoutNote[]);
    if (rows.length) await db.sets.bulkAdd(rows as SetRow[]);

    return {
      exercisesAdded: plan.exercises.add.length,
      exercisesUpdated: plan.exercises.update.length,
      routinesAdded: plan.routines.add.length,
      routinesUpdated: plan.routines.update.length,
      workouts: groups.length,
      sets: rows.length,
    };
  });
}
