// The workout log as a CSV file: one self-contained row per set, for Google Sheets, charts and
// other tools. CSV can go to the share sheet on Android, unlike .xlsx.
import { db } from './db.ts';
import { prefs } from './prefs.svelte.ts';
import { weightToFile } from './weight.ts';

const pad = (n: number) => String(n).padStart(2, '0');
const day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** "2026-12-14 18:05", which Google Sheets and Excel read as a date and time. */
const dateTime = (ts: number) => {
  const d = new Date(ts);
  return `${day(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Quotes a value when it holds a comma, quote or line break (RFC 4180). */
function cell(v: string | number): string {
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function exportLogCsv(): Promise<Blob> {
  const [exercises, routines, workouts, sets, notes] = await Promise.all([
    db.exercises.toArray(),
    db.routines.toArray(),
    db.workouts.toArray(),
    db.sets.toArray(),
    db.notes.toArray(),
  ]);
  const exById = new Map(exercises.map((e) => [e.id!, e]));
  const routineById = new Map(routines.map((r) => [r.id!, r]));
  const workoutById = new Map(workouts.map((w) => [w.id!, w]));

  const rows: (string | number)[][] = [
    ['date', 'workout_start', 'routine', 'exercise', 'muscle_group', 'set', 'weight', 'reps_or_seconds', 'measure', 'volume', 'workout_finished', 'weight_unit', 'note'],
  ];
  // A note goes on its exercise's first set that day, or on a row of its own if there were no sets.
  const noteFor = new Map(notes.map((n) => [`${n.workoutId}|${n.exerciseId}`, n.text]));
  const logged = new Set(sets.map((s) => `${s.workoutId}|${s.exerciseId}`));
  const alone = notes.filter((n) => !logged.has(`${n.workoutId}|${n.exerciseId}`)).map((n) => ({ ...n, setNumber: 0, weight: 0, reps: 0 }));
  const sorted = [...sets, ...alone].sort((a, b) => a.at - b.at || a.workoutId - b.workoutId || a.exerciseId - b.exerciseId || a.setNumber - b.setNumber);
  for (const s of sorted) {
    const w = workoutById.get(s.workoutId);
    const ex = exById.get(s.exerciseId);
    const weighted = s.setNumber > 0 && ex?.usesWeight !== false;
    const routine = w?.routineId != null ? (routineById.get(w.routineId)?.name ?? '') : '';
    const key = `${s.workoutId}|${s.exerciseId}`;
    rows.push([
      day(new Date(s.at)),
      dateTime(w?.startedAt ?? s.at),
      routine,
      ex?.name ?? '',
      ex?.muscleGroup ?? '',
      s.setNumber || '',
      weighted ? weightToFile(s.weight) : '',
      s.setNumber ? s.reps : '',
      ex?.measure ?? 'reps',
      weighted && ex?.measure !== 'seconds' ? Math.round(weightToFile(s.weight) * s.reps * 100) / 100 : '',
      w?.finished ? 'yes' : 'no',
      weighted ? prefs.weightUnit : '',
      noteFor.get(key) ?? '',
    ]);
    noteFor.delete(key);
  }
  // The byte-order mark lets Excel read names with accents correctly; Google Sheets ignores it.
  const text = '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
  return new Blob([text], { type: 'text/csv' });
}
