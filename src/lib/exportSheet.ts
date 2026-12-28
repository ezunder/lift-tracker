import * as XLSX from 'xlsx';
import { db } from './db.ts';
import { routineStatuses } from './history.ts';
import { musclesText } from './muscles.ts';
import { prefs } from './prefs.svelte.ts';
import { weightToFile } from './weight.ts';

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Local timestamp -> Excel date serial (the reverse of the importer). */
function toSerial(ts: number): number {
  const d = new Date(ts);
  const utc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds());
  return (utc - Date.UTC(1899, 11, 30)) / 86_400_000;
}

function formatDates(ws: XLSX.WorkSheet, cells: [row: number, col: number][]) {
  for (const [r, c] of cells) {
    const cell = ws[XLSX.utils.encode_cell({ r, c })];
    if (cell) cell.z = 'yyyy-mm-dd hh:mm';
  }
}

/**
 * Exercises, Routines and Logs tabs, in the same layout the importer reads.
 * Logs has one row per set, since sets can have different weights. Photos aren't included.
 */
export async function exportWorkbook(): Promise<Blob> {
  const [exercises, routines, workouts, sets] = await Promise.all([
    db.exercises.toArray(),
    db.routines.orderBy('position').toArray(),
    db.workouts.toArray(),
    db.sets.toArray(),
  ]);
  const exById = new Map(exercises.map((e) => [e.id!, e]));
  const routineById = new Map(routines.map((r) => [r.id!, r]));
  const workoutById = new Map(workouts.map((w) => [w.id!, w]));
  const statuses = await routineStatuses(routines);

  const exRows: unknown[][] = [['name', 'muscle_group', 'measure', 'default_reps', 'instructions', 'tips', 'url', 'youtube_url', 'notes', 'hidden', 'uses_weight', 'primary_muscles', 'secondary_muscles', 'further_reading']];
  for (const e of [...exercises].sort((a, b) => a.muscleGroup.localeCompare(b.muscleGroup) || a.name.localeCompare(b.name))) {
    exRows.push([e.name, e.muscleGroup, e.measure, e.defaultReps.join(', '), e.instructions, e.tips, e.url, e.youtubeUrl, e.notes, e.hidden ? 'yes' : '', e.usesWeight === false ? 'no' : 'yes', musclesText(e.primaryMuscles), musclesText(e.secondaryMuscles), e.furtherReading ?? '']);
  }
  const wsEx = XLSX.utils.aoa_to_sheet(exRows);
  wsEx['!cols'] = [{ wch: 26 }, { wch: 14 }, { wch: 9 }, { wch: 14 }, { wch: 50 }, { wch: 40 }, { wch: 30 }, { wch: 30 }, { wch: 24 }, { wch: 7 }, { wch: 11 }];

  const longest = Math.max(0, ...routines.map((r) => r.exerciseIds.length));
  const rtRows: unknown[][] = [
    ['Routine Name', ...routines.map((r) => r.name)],
    ['Last Completed', ...routines.map((r) => {
      const t = statuses.get(r.id!)?.lastDone;
      return t ? toSerial(t) : null;
    })],
  ];
  for (let i = 0; i < longest; i++) rtRows.push([`Exercise ${i + 1}`, ...routines.map((r) => exById.get(r.exerciseIds[i])?.name ?? null)]);
  const wsRt = XLSX.utils.aoa_to_sheet(rtRows);
  formatDates(wsRt, routines.map((_, i) => [1, i + 1]));
  wsRt['!cols'] = [{ wch: 15 }, ...routines.map(() => ({ wch: 22 }))];

  const sorted = [...sets].sort((a, b) => a.at - b.at || a.workoutId - b.workoutId || a.exerciseId - b.exerciseId || a.setNumber - b.setNumber);
  const logRows: unknown[][] = [['Date', 'Routine', 'Exercise', 'Set', `Weight (${prefs.weightUnit})`, 'Reps']];
  for (const s of sorted) {
    const rid = workoutById.get(s.workoutId)?.routineId;
    logRows.push([toSerial(s.at), rid != null ? (routineById.get(rid)?.name ?? '') : '', exById.get(s.exerciseId)?.name ?? '', s.setNumber, weightToFile(s.weight), s.reps]);
  }
  const wsLog = XLSX.utils.aoa_to_sheet(logRows);
  formatDates(wsLog, sorted.map((_, i) => [i + 1, 0]));
  wsLog['!cols'] = [{ wch: 17 }, { wch: 22 }, { wch: 26 }, { wch: 5 }, { wch: 11 }, { wch: 6 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsEx, 'Exercises');
  XLSX.utils.book_append_sheet(wb, wsRt, 'Routines');
  XLSX.utils.book_append_sheet(wb, wsLog, 'Logs');
  const data = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Blob([data], { type: XLSX_TYPE });
}
