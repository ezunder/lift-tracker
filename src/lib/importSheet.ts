import * as XLSX from 'xlsx';
import { parseReps } from './format.ts';
import type { Exercise, Measure, SetValues } from './types.ts';
import { parseMuscles } from './muscles.ts';
import { NOTE_MAX } from './notes.ts';
import { prefs, type WeightUnit } from './prefs.svelte.ts';
import { weightFromFile } from './weight.ts';

export interface ParsedRoutine {
  name: string;
  exerciseNames: string[];
  lastDone: number | null;
}

/** One exercise done at one time, with all its sets. */
export interface ParsedLog {
  at: number;
  exercise: string;
  routine: string | null;
  /** Empty when the file only has a note for that time. */
  sets: SetValues[];
  note?: string;
  remind?: boolean;
}

export interface ParsedBook {
  exercises: Omit<Exercise, 'id'>[];
  /** Whether the file says which exercises are hidden. */
  hasHiddenColumn: boolean;
  /** Whether the file has the always-shown notes from before workout notes. */
  hasNotesColumn: boolean;
  routines: ParsedRoutine[];
  logs: ParsedLog[];
  warnings: string[];
}

/** "yes" / "no" -> true / false; blank or anything else -> undefined. */
const yesNo = (s: string): boolean | undefined => (/^(yes|y|true|1|x)$/i.test(s) ? true : /^(no|n|false|0)$/i.test(s) ? false : undefined);

/** Exercises measured in seconds when the spreadsheet has no "measure" column. */
const TIMED = new Set(['plank', 'lateral hold', 'arm circles', 'stair steps']);

const isExample = (name: string) => /^example:/i.test(name);

const str = (v: unknown): string => (v == null ? '' : String(v).trim());

const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : parseFloat(str(v));
  return Number.isFinite(n) ? n : null;
};

/** A weight, which as text may have a decimal comma: "12,5". */
const weightNum = (v: unknown) => num(typeof v === 'number' ? v : str(v).replace(/^(-?\d+),(\d{1,2})(?![\d,])/, '$1.$2'));

/** Excel date serial (or date text) -> local timestamp. */
function toTimestamp(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) {
    const days = Math.floor(v);
    const ms = Math.round((v - days) * 86_400_000);
    return new Date(1899, 11, 30 + days, 0, 0, 0, ms).getTime();
  }
  if (v instanceof Date) return v.getTime();
  const s = str(v);
  if (!s) return null;
  // A date alone, like 2026-12-14, is that day here. Date.parse would read it as midnight in London.
  const day = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (day) {
    const [y, m, d] = day.slice(1).map(Number);
    const date = new Date(y, m - 1, d);
    return date.getMonth() === m - 1 && date.getDate() === d ? date.getTime() : null;
  }
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : t;
}

function sheetRows(wb: XLSX.WorkBook, name: string): unknown[][] | null {
  const key = wb.SheetNames.find((n) => n.trim().toLowerCase() === name);
  if (!key) return null;
  return XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[key], { header: 1, raw: true, defval: null, blankrows: false });
}

/** Matches names ignoring case, extra spaces and a trailing "s". */
function makeResolver(names: string[]): (raw: string) => string | null {
  const byKey = new Map(names.map((n) => [n.toLowerCase(), n]));
  return (raw) => {
    const k = raw.trim().replace(/\s+/g, ' ').toLowerCase();
    return byKey.get(k) ?? (k.endsWith('s') ? byKey.get(k.slice(0, -1)) : undefined) ?? byKey.get(k + 's') ?? null;
  };
}

export function parseWorkbook(data: ArrayBuffer): ParsedBook {
  const wb = XLSX.read(data, { type: 'array' });
  const warnings: string[] = [];

  // Exercises
  const exRows = sheetRows(wb, 'exercises');
  if (!exRows) throw new Error('This file has no "Exercises" tab.');
  const head = (exRows[0] ?? []).map((h) => str(h).toLowerCase());
  const col = (name: string) => head.indexOf(name);
  const c = {
    name: col('name'),
    group: col('muscle_group'),
    reps: col('default_reps'),
    instructions: col('instructions'),
    tips: col('tips'),
    url: col('url'),
    youtube: col('youtube_url'),
    notes: col('notes'),
    measure: col('measure'),
    hidden: col('hidden'),
    usesWeight: col('uses_weight'),
    primary: col('primary_muscles'),
    secondary: col('secondary_muscles'),
    reading: col('further_reading'),
  };
  if (c.name < 0) throw new Error('The "Exercises" tab needs a "name" column.');
  const cell = (r: unknown[], i: number) => (i < 0 ? null : r[i]);
  // A file without the muscle columns leaves muscles unset, so the app fills them in or keeps the phone's.
  const muscles = (name: string, i: number, r: unknown[]): string[] | undefined => {
    if (i < 0) return undefined;
    const p = parseMuscles(str(cell(r, i)));
    for (const w of p.unknown) warnings.push(`In "${name}", the muscle "${w}" isn't one the app knows, so it was left out.`);
    return p.muscles;
  };

  const exercises: Omit<Exercise, 'id'>[] = [];
  const seen = new Set<string>();
  for (const r of exRows.slice(1)) {
    const name = str(cell(r, c.name)).replace(/\s+/g, ' ');
    // Examples in the blank template (templateWorkbook in exportSheet.ts).
    if (!name || isExample(name)) continue;
    if (seen.has(name.toLowerCase())) {
      warnings.push(`Skipped a second exercise named "${name}".`);
      continue;
    }
    seen.add(name.toLowerCase());
    const m = str(cell(r, c.measure)).toLowerCase();
    const measure: Measure = m.startsWith('sec')
      ? 'seconds'
      : m.startsWith('rep')
        ? 'reps'
        : TIMED.has(name.toLowerCase())
          ? 'seconds'
          : 'reps';
    exercises.push({
      name,
      muscleGroup: str(cell(r, c.group)) || 'Other',
      measure,
      defaultReps: parseReps(cell(r, c.reps)),
      instructions: str(cell(r, c.instructions)),
      tips: str(cell(r, c.tips)),
      url: str(cell(r, c.url)),
      youtubeUrl: str(cell(r, c.youtube)),
      notes: str(cell(r, c.notes)),
      hidden: /^(yes|y|true|1|x)$/i.test(str(cell(r, c.hidden))),
      usesWeight: yesNo(str(cell(r, c.usesWeight))),
      primaryMuscles: muscles(name, c.primary, r),
      secondaryMuscles: muscles(name, c.secondary, r),
      // Files from before this column keep what's in the app.
      furtherReading: c.reading < 0 ? undefined : str(cell(r, c.reading)),
    });
  }
  const resolve = makeResolver(exercises.map((e) => e.name));

  // Routines: one column per routine; rows "Routine Name", "Last Completed", "Exercise 1", ...
  const routines: ParsedRoutine[] = [];
  const rtRows = sheetRows(wb, 'routines');
  if (rtRows) {
    const label = (r: unknown[]) => str(r[0]).toLowerCase();
    const nameRow = rtRows.find((r) => label(r).startsWith('routine')) ?? rtRows[0];
    const lastRow = rtRows.find((r) => label(r).startsWith('last'));
    const stepRows = rtRows.filter((r) => label(r).startsWith('exercise'));
    for (let i = 1; i < (nameRow?.length ?? 0); i++) {
      const name = str(nameRow[i]);
      if (!name || isExample(name)) continue;
      const exerciseNames: string[] = [];
      for (const row of stepRows) {
        const raw = str(row[i]);
        if (!raw) continue;
        const match = resolve(raw);
        if (!match) {
          warnings.push(`In "${name}", "${raw}" doesn't match any exercise, so it was left out.`);
          continue;
        }
        if (match !== raw) warnings.push(`In "${name}", "${raw}" was matched to "${match}".`);
        exerciseNames.push(match);
      }
      routines.push({ name, exerciseNames, lastDone: lastRow ? toTimestamp(lastRow[i]) : null });
    }
  }

  // Logs, in either layout:
  //   one row per exercise:  Date, Exercise, Weight, Set 1 ... Set N   (the original Google Sheet)
  //   one row per set:       Date, Routine, Exercise, Set, Weight, Reps, Note, Remind (this app's export)
  const logs: ParsedLog[] = [];
  const logRows = sheetRows(wb, 'logs');
  if (logRows && logRows.length > 1) {
    const lh = logRows[0].map((h) => str(h).toLowerCase());
    const li = {
      date: lh.indexOf('date'),
      exercise: lh.indexOf('exercise'),
      weight: lh.findIndex((h) => /^weight\b/.test(h)),
      routine: lh.indexOf('routine'),
      set: lh.indexOf('set'),
      note: lh.indexOf('note'),
      remind: lh.indexOf('remind'),
      reps: lh.findIndex((h) => h === 'reps' || h === 'reps or seconds'),
    };
    const setCols = lh.map((h, i) => (/^set\s*\d+$/.test(h) ? i : -1)).filter((i) => i >= 0);
    // "Weight (kg)" and "Weight (lb)" say their unit; a plain "Weight" is in the app's.
    const named = /\b(kg|lb)s?\b/.exec(lh[li.weight] ?? '')?.[1] as WeightUnit | undefined;
    const unit = named ?? prefs.weightUnit;
    if (li.weight >= 0 && !named && unit === 'kg') warnings.push('The "Logs" tab doesn\'t say if weights are in lb or kg, so they were read as kg.');
    const perSet = li.set >= 0 && li.reps >= 0;
    if (li.date < 0 || li.exercise < 0 || (!perSet && setCols.length === 0)) {
      warnings.push('The "Logs" tab has columns this version doesn\'t recognize, so history was not imported.');
    } else {
      const unknown = new Map<string, number>();
      let bad = 0;
      let negative = 0;
      const byKey = new Map<string, ParsedLog & { order: number[] }>();
      for (const r of logRows.slice(1)) {
        const at = toTimestamp(r[li.date]);
        const raw = str(r[li.exercise]);
        const weight = weightFromFile(weightNum(cell(r, li.weight)) ?? 0, unit);
        const values = perSet
          ? [num(r[li.reps])].filter((n): n is number => n != null)
          : setCols.map((i) => num(r[i])).filter((n): n is number => n != null);
        const note = perSet ? str(cell(r, li.note)).slice(0, NOTE_MAX) : '';
        if (!raw && at == null && values.length === 0 && !note) continue;
        const exercise = raw ? resolve(raw) : null;
        if (raw && !exercise) {
          unknown.set(raw, (unknown.get(raw) ?? 0) + 1);
          continue;
        }
        if (at == null || !exercise || (values.length === 0 && !note)) {
          bad++;
          continue;
        }
        if (weight < 0 || values.some((n) => n < 0)) {
          negative++;
          continue;
        }
        const routine = str(cell(r, li.routine)) || null;
        if (!perSet) {
          logs.push({ at, exercise, routine, sets: values.map((reps) => ({ weight, reps })) });
          continue;
        }
        const key = `${at}|${exercise}`;
        let log = byKey.get(key);
        if (!log) {
          log = { at, exercise, routine, sets: [], order: [] };
          byKey.set(key, log);
          logs.push(log);
        }
        if (note && !log.note) {
          log.note = note;
          log.remind = yesNo(str(cell(r, li.remind))) === true;
        }
        if (values.length === 0) continue;
        log.sets.push({ weight, reps: values[0] });
        log.order.push(num(r[li.set]) ?? log.order.length + 1);
      }
      // Put each exercise's sets in set-number order.
      for (const log of byKey.values()) {
        const idx = log.sets.map((_, i) => i).sort((a, b) => log.order[a] - log.order[b]);
        log.sets = idx.map((i) => log.sets[i]);
        delete (log as Partial<typeof log>).order;
      }
      for (const [name, n] of unknown) warnings.push(`${n} log ${n === 1 ? 'row' : 'rows'} for "${name}" skipped: no exercise has that name.`);
      if (negative) warnings.push(`${negative} log ${negative === 1 ? 'row was' : 'rows were'} skipped because the weight or reps were below zero.`);
      if (bad) warnings.push(`${bad} log ${bad === 1 ? 'row was' : 'rows were'} skipped because the date, exercise or reps were missing.`);
    }
  }

  return { exercises, hasHiddenColumn: c.hidden >= 0, hasNotesColumn: c.notes >= 0, routines, logs, warnings };
}
