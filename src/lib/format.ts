import { prefs } from './prefs.svelte.ts';
import type { Measure, SetValues } from './types.ts';
import { fmtWeight } from './weight.ts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Nov 16", or "Nov 16, 2025" when not in the current year (or when asked). */
export function fmtDate(ts: number, withYear = false): string {
  const d = new Date(ts);
  const s = `${MONTHS[d.getMonth()]} ${d.getDate()}`;
  return withYear || d.getFullYear() !== new Date().getFullYear() ? `${s}, ${d.getFullYear()}` : s;
}

/** "Mon, Nov 16, 2026 · 9:23 PM" */
export function fmtDateTime(ts: number): string {
  const d = new Date(ts);
  const date = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return `${date} · ${time}`;
}

const two = (n: number) => String(n).padStart(2, '0');
/** A day and a time as date and time boxes hold them, and back. NaN if either is empty. */
export function dateInput(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
export function timeInput(ts: number): string {
  const d = new Date(ts);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
}
export const fromInputs = (date: string, time: string) => (date && time ? new Date(`${date}T${time}`).getTime() : NaN);

/** Rounds to one decimal and drops a trailing ".0". */
export function fmtNum(n: number): string {
  return String(Math.round(n * 10) / 10);
}

/** "12, 10, 10,8" or "12 10 10" -> [12, 10, 10, 8]. */
export function parseReps(v: unknown): number[] {
  return String(v ?? '')
    .split(/[^0-9.]+/)
    .filter((s) => s !== '')
    .map(Number)
    .filter((n) => Number.isFinite(n));
}

/** "30 lb × 12, 12, 12", "30 / 25 lb × 12, 10", "12, 12 reps" or "30, 30 s", with weights in the chosen unit. */
export function describeSets(sets: SetValues[], measure: Measure): string {
  const reps = sets.map((s) => fmtNum(s.reps)).join(', ') + (measure === 'seconds' ? ' s' : '');
  const weights = sets.map((s) => s.weight);
  if (weights.every((w) => w === 0)) return measure === 'seconds' ? reps : `${reps} reps`;
  const w = weights.every((x) => x === weights[0]) ? fmtWeight(weights[0]) : weights.map(fmtWeight).join(' / ');
  return `${w} ${prefs.weightUnit} × ${reps}`;
}
