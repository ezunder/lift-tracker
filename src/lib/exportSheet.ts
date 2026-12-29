import * as XLSX from 'xlsx';
import { db } from './db.ts';
import { routineStatuses } from './history.ts';
import { MUSCLES, musclesText } from './muscles.ts';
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

const EXERCISE_COLUMNS = ['name', 'muscle_group', 'measure', 'default_reps', 'instructions', 'tips', 'url', 'youtube_url', 'hidden', 'uses_weight', 'primary_muscles', 'secondary_muscles', 'further_reading'];

/** The importer skips names that start with this, so the template's examples never land in the app. */
const EXAMPLE = 'Example:';

/** An empty spreadsheet to fill in, with an example of each thing and a tab that explains the columns. */
export function templateWorkbook(): Blob {
  const wsEx = XLSX.utils.aoa_to_sheet([
    EXERCISE_COLUMNS,
    [`${EXAMPLE} Goblet Squat`, 'Quads', 'reps', '12, 12, 12', '1. Hold one dumbbell against your chest.\n2. Sit down between your hips.\n3. Push through your feet to stand up.', '1. Keep your heels down.', 'Example page https://example.com', '', '', 'yes', 'Quads', 'Glutes, Hamstrings', ''],
  ]);
  wsEx['!cols'] = [26, 14, 9, 14, 50, 40, 30, 30, 7, 11, 20, 24, 30].map((wch) => ({ wch }));
  const wsRt = XLSX.utils.aoa_to_sheet([
    ['Routine Name', `${EXAMPLE} Leg Day`],
    ['Exercise 1', `${EXAMPLE} Goblet Squat`],
    ...Array.from({ length: 9 }, (_, i) => [`Exercise ${i + 2}`]),
  ]);
  wsRt['!cols'] = [{ wch: 15 }, { wch: 26 }, { wch: 26 }];
  const wsHelp = XLSX.utils.aoa_to_sheet([
    ['How to fill this in'],
    [`Anything that starts with "${EXAMPLE}" is skipped when you import, so you can leave the examples or delete them.`],
    ['Exercises tab: one exercise per row. Only the name is required.'],
    ['Routines tab: one routine per column. Write its name at the top and its exercises below, spelled as in the Exercises tab.'],
    ['When you finish, import the file in Settings › Data.'],
    ['If the app already has an exercise with the same name, it takes its details from this file, and empty cells clear them.'],
    [],
    ['Column', 'What to write'],
    ['name', 'The exercise name. Each one must be different.'],
    ['muscle_group', 'The heading it goes under, such as Chest or Back.'],
    ['measure', 'reps, or seconds for holds such as a plank.'],
    ['default_reps', 'One number per set, separated by commas: 12, 10, 8'],
    ['instructions', 'The steps. For a new line in a cell, press Alt+Enter (Option+Return on a Mac).'],
    ['tips', 'Extra advice.'],
    ['url', 'Web articles and more videos, one per line: title, then link.'],
    ['youtube_url', 'One YouTube link.'],
    ['hidden', 'yes to hide the exercise. Otherwise leave it empty.'],
    ['uses_weight', 'no for bodyweight exercises. Otherwise yes.'],
    ['primary_muscles', `Shown in red on the diagram, separated by commas. Choose from: ${musclesText(MUSCLES.map((m) => m.id))}`],
    ['secondary_muscles', 'Shown in amber. Same choices.'],
    ['further_reading', 'Journal articles, one per line: title, then link.'],
  ]);
  wsHelp['!cols'] = [{ wch: 20 }, { wch: 100 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsEx, 'Exercises');
  XLSX.utils.book_append_sheet(wb, wsRt, 'Routines');
  XLSX.utils.book_append_sheet(wb, wsHelp, 'Help');
  return new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer], { type: XLSX_TYPE });
}

/**
 * Exercises, Routines and Logs tabs, in the same layout the importer reads.
 * Logs has one row per set, since sets can have different weights, and workout notes. Photos aren't included.
 */
export async function exportWorkbook(): Promise<Blob> {
  const [exercises, routines, workouts, sets, notes] = await Promise.all([
    db.exercises.toArray(),
    db.routines.orderBy('position').toArray(),
    db.workouts.toArray(),
    db.sets.toArray(),
    db.notes.toArray(),
  ]);
  const exById = new Map(exercises.map((e) => [e.id!, e]));
  const routineById = new Map(routines.map((r) => [r.id!, r]));
  const workoutById = new Map(workouts.map((w) => [w.id!, w]));
  const statuses = await routineStatuses(routines);

  // Always-shown notes from before workout notes get a column only while some are left.
  const oldNotes = exercises.some((e) => e.notes);
  const exRows: unknown[][] = [[...EXERCISE_COLUMNS, ...(oldNotes ? ['notes'] : [])]];
  for (const e of [...exercises].sort((a, b) => a.muscleGroup.localeCompare(b.muscleGroup) || a.name.localeCompare(b.name))) {
    exRows.push([e.name, e.muscleGroup, e.measure, e.defaultReps.join(', '), e.instructions, e.tips, e.url, e.youtubeUrl, e.hidden ? 'yes' : '', e.usesWeight === false ? 'no' : 'yes', musclesText(e.primaryMuscles), musclesText(e.secondaryMuscles), e.furtherReading ?? '', ...(oldNotes ? [e.notes] : [])]);
  }
  const wsEx = XLSX.utils.aoa_to_sheet(exRows);
  wsEx['!cols'] = [{ wch: 26 }, { wch: 14 }, { wch: 9 }, { wch: 14 }, { wch: 50 }, { wch: 40 }, { wch: 30 }, { wch: 30 }, { wch: 7 }, { wch: 11 }];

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

  // A note goes on its exercise's first set that day, or on a row of its own if there were no sets.
  const noteFor = new Map(notes.map((n) => [`${n.workoutId}|${n.exerciseId}`, n]));
  const logged = new Set(sets.map((s) => `${s.workoutId}|${s.exerciseId}`));
  const alone = notes.filter((n) => !logged.has(`${n.workoutId}|${n.exerciseId}`)).map((n) => ({ ...n, setNumber: 0, weight: 0, reps: 0 }));
  const sorted = [...sets, ...alone].sort((a, b) => a.at - b.at || a.workoutId - b.workoutId || a.exerciseId - b.exerciseId || a.setNumber - b.setNumber);
  const logRows: unknown[][] = [['Date', 'Routine', 'Exercise', 'Set', `Weight (${prefs.weightUnit})`, 'Reps', 'Note', 'Remind']];
  for (const s of sorted) {
    const rid = workoutById.get(s.workoutId)?.routineId;
    const key = `${s.workoutId}|${s.exerciseId}`;
    const note = noteFor.get(key);
    noteFor.delete(key);
    logRows.push([toSerial(s.at), rid != null ? (routineById.get(rid)?.name ?? '') : '', exById.get(s.exerciseId)?.name ?? '', ...(s.setNumber ? [s.setNumber, weightToFile(s.weight), s.reps] : [null, null, null]), note?.text ?? null, note?.remind ? 'yes' : null]);
  }
  const wsLog = XLSX.utils.aoa_to_sheet(logRows);
  formatDates(wsLog, sorted.map((_, i) => [i + 1, 0]));
  wsLog['!cols'] = [{ wch: 17 }, { wch: 22 }, { wch: 26 }, { wch: 5 }, { wch: 11 }, { wch: 6 }, { wch: 40 }, { wch: 8 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsEx, 'Exercises');
  XLSX.utils.book_append_sheet(wb, wsRt, 'Routines');
  XLSX.utils.book_append_sheet(wb, wsLog, 'Logs');
  const data = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Blob([data], { type: XLSX_TYPE });
}
