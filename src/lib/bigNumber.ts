// Catches typing slips such as 1000 instead of 100, which would throw off the chart and records.
import { ask } from './dialog.svelte.ts';
import { fmtNum } from './format.ts';
import { prefs } from './prefs.svelte.ts';
import { fmtWeight } from './weight.ts';
import type { Exercise, SetValues } from './types.ts';

type Kind = 'weight' | 'reps' | 'seconds';

/** Weights are in pounds, as saved. */
const LIMITS: Record<Kind, { jump: number; first: number }> = {
  // jump: always allowed above the most done before, so small numbers can grow without a question.
  // first: the most allowed without a question when there's nothing to compare with.
  weight: { jump: 50, first: 300 },
  reps: { jump: 20, first: 100 },
  seconds: { jump: 60, first: 600 },
};

/** Whether a number is more than double the most done before, and well above it. */
export function isUnusual(value: number, kind: Kind, before: number[]): boolean {
  const most = Math.max(0, ...before);
  const { jump, first } = LIMITS[kind];
  return value > (most > 0 ? Math.max(most * 2, most + jump) : first);
}

/**
 * Asks about an unusually big number. `before` holds the sets done before, to compare with. `onScreen`
 * holds the sets being edited: a number no bigger than one of those isn't asked about again. Resolves
 * true if it's fine to use.
 */
export async function confirmBig(value: number, key: 'weight' | 'reps', exercise: Exercise, before: SetValues[], onScreen: SetValues[]): Promise<boolean> {
  const kind: Kind = key === 'weight' ? 'weight' : exercise.measure === 'seconds' ? 'seconds' : 'reps';
  const past = before.map((s) => s[key]);
  if (onScreen.some((s) => s[key] >= value) || !isUnusual(value, kind, past)) return true;
  const show = (n: number) => (kind === 'weight' ? `${fmtWeight(n)} ${prefs.weightUnit}` : `${fmtNum(n)} ${kind}`);
  const most = Math.max(0, ...past);
  return ask({
    title: `Is ${show(value)} right?`,
    message: most > 0 ? `That's much more than your usual. The most so far is ${show(most)}.` : "That's unusually high.",
    ok: 'Yes, use it',
    cancel: 'No, go back',
  });
}
