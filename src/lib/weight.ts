// Weights are always saved in pounds, so history, records and backups mean the same thing whichever
// unit is chosen. These convert between saved weights and the unit shown on screen.
import { prefs, type WeightUnit } from './prefs.svelte.ts';

const KG_PER_LB = 0.45359237;

/** Pounds to one decimal; kilograms to two, for 1.25 kg plates. */
function round(n: number, unit: WeightUnit): number {
  const k = unit === 'kg' ? 100 : 10;
  return Math.round(n * k) / k;
}

/** A saved weight, as the number to show. */
export const shownWeight = (lb: number, unit: WeightUnit = prefs.weightUnit): number => round(unit === 'kg' ? lb * KG_PER_LB : lb, unit);

/** A number typed or read in the given unit, as the weight to save. */
export const savedWeight = (n: number, unit: WeightUnit = prefs.weightUnit): number => (unit === 'kg' ? round(n, unit) / KG_PER_LB : round(n, unit));

/** For files: pounds exactly as saved, or kilograms. */
export const weightToFile = (lb: number): number => (prefs.weightUnit === 'kg' ? shownWeight(lb) : lb);
export const weightFromFile = (n: number, unit: WeightUnit): number => (unit === 'kg' ? n / KG_PER_LB : n);

export const fmtWeight = (lb: number): string => String(shownWeight(lb));

/**
 * A saved weight after one tap of + (1) or − (-1). A number left over from converting, such as
 * 9.07 kg, goes to the next whole step instead of staying uneven.
 */
export function stepWeight(lb: number, direction: 1 | -1): number {
  const { weightStep: step } = prefs;
  const now = shownWeight(lb);
  const even = Number.isInteger(now * 4);
  const next = even ? now + direction * step : (direction > 0 ? Math.ceil(now / step) : Math.floor(now / step)) * step;
  return savedWeight(Math.max(0, next));
}
