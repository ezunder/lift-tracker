import { getKV, setKV } from './db.ts';
import { defaultChartViews, readChartViews, type ChartViews } from './chartViews.ts';
import { DEFAULT_SET_COLORS, DEFAULT_WEIGHT_STEP, WEIGHT_STEPS } from './settings.ts';
import type { BodyType } from './bodyShapes.ts';
import type { ExerciseSort } from './organize.ts';

export type Theme = 'dark' | 'light' | 'system';
export const THEMES: { id: Theme; label: string }[] = [
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
  { id: 'system', label: 'Match phone' },
];
export type WeightUnit = 'lb' | 'kg';
export const WEIGHT_UNITS: { id: WeightUnit; label: string }[] = [
  { id: 'lb', label: 'Pounds (lb)' },
  { id: 'kg', label: 'Kilograms (kg)' },
];
export const BODY_TYPES: { id: BodyType; label: string }[] = [
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
];
/** Also kept in localStorage so index.html can apply it before the app loads, with no flash. */
export const THEME_STORAGE_KEY = 'lift-tracker-theme';

/** Settings the whole app reads. Stored on the phone and included in backups. */
export const prefs = $state({
  setColors: [...DEFAULT_SET_COLORS],
  /** The buttons above each history chart. */
  chartViews: defaultChartViews(),
  /** The unit weights are shown and typed in. They're saved in pounds either way; see weight.ts. */
  weightUnit: 'lb' as WeightUnit,
  weightStep: DEFAULT_WEIGHT_STEP,
  theme: 'system' as Theme,
  /** Keep the screen from turning off while a workout is open. */
  keepScreenOn: true,
  /** Let two fingers zoom the screen. Off to start with, as zooming slides the fixed bars out of view. */
  zoom: false,
  /** The figure used for the muscle diagrams. */
  bodyType: 'male' as BodyType,
  /** Remembered order of the History list, the exercise browser and Settings > Exercises. */
  historySort: 'group' as ExerciseSort,
  singleSort: 'group' as ExerciseSort,
  /** On how many visits to "View Details" they have swiped. After a few, the hint about it isn't needed. */
  swipeVisits: 0,
  /** The theme actually showing: "system" resolved to dark or light. */
  shown: 'dark' as 'dark' | 'light',
});

const systemDark = matchMedia('(prefers-color-scheme: dark)');
systemDark.addEventListener('change', applyTheme);

function applyTheme() {
  prefs.shown = prefs.theme === 'system' ? (systemDark.matches ? 'dark' : 'light') : prefs.theme;
  document.documentElement.dataset.theme = prefs.shown;
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#000');
}

/** Off is how index.html and app.css start out. iPhones go by the touch rule in app.css, not the viewport. */
function applyZoom() {
  document.documentElement.toggleAttribute('data-zoom', prefs.zoom);
  const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (viewport) viewport.content = `width=device-width, initial-scale=1.0, viewport-fit=cover${prefs.zoom ? '' : ', maximum-scale=1, user-scalable=no'}`;
}

export async function loadPrefs(): Promise<void> {
  const colors = await getKV<string[]>('setColors');
  const step = await getKV<number>('weightStep');
  // Phones from when the app started out dark, where no theme was ever picked, have only the localStorage copy: they stay dark.
  const theme = (await getKV<Theme>('theme')) ?? localStorage.getItem(THEME_STORAGE_KEY);
  prefs.keepScreenOn = (await getKV<boolean>('keepScreenOn')) !== false;
  prefs.zoom = (await getKV<boolean>('zoom')) === true;
  prefs.bodyType = (await getKV('bodyType')) === 'female' ? 'female' : 'male';
  prefs.historySort = asSort(await getKV('historySort'));
  prefs.singleSort = asSort(await getKV('singleSort'));
  prefs.swipeVisits = (await getKV<number>('swipeVisits')) ?? 0;
  prefs.setColors = Array.isArray(colors) && colors.length > 0 ? colors : [...DEFAULT_SET_COLORS];
  prefs.chartViews = readChartViews(await getKV('chartViews'));
  prefs.weightUnit = (await getKV('weightUnit')) === 'kg' ? 'kg' : 'lb';
  prefs.weightStep = typeof step === 'number' && step > 0 ? step : DEFAULT_WEIGHT_STEP;
  prefs.theme = THEMES.find((t) => t.id === theme)?.id ?? 'system';
  localStorage.setItem(THEME_STORAGE_KEY, prefs.theme);
  applyTheme();
  applyZoom();
}

export async function saveSetColors(colors: string[]): Promise<void> {
  prefs.setColors = [...colors];
  await setKV('setColors', [...colors]);
}

export async function saveChartViews({ views, first }: ChartViews): Promise<void> {
  // Two plain copies: the settings store can't hold Svelte's reactive objects.
  const plain = (): ChartViews => ({ views: views.map((v) => ({ kind: v.kind, n: v.n })), first });
  const saved = plain();
  prefs.chartViews = plain();
  await setKV('chartViews', saved);
}

export async function saveWeightStep(step: number): Promise<void> {
  prefs.weightStep = step;
  await setKV('weightStep', step);
}

export async function saveWeightUnit(unit: WeightUnit): Promise<void> {
  prefs.weightUnit = unit;
  await setKV('weightUnit', unit);
  if (!WEIGHT_STEPS[unit].includes(prefs.weightStep)) await saveWeightStep(DEFAULT_WEIGHT_STEP);
}

export async function saveTheme(theme: Theme): Promise<void> {
  prefs.theme = theme;
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  applyTheme();
  await setKV('theme', theme);
}

export async function saveBodyType(type: BodyType): Promise<void> {
  prefs.bodyType = type;
  await setKV('bodyType', type);
}

const asSort = (v: unknown): ExerciseSort => (v === 'name' || v === 'recent' ? v : 'group');

export async function saveSort(which: 'historySort' | 'singleSort', sort: ExerciseSort): Promise<void> {
  prefs[which] = sort;
  await setKV(which, sort);
}

export async function countSwipeVisit(): Promise<void> {
  prefs.swipeVisits++;
  await setKV('swipeVisits', prefs.swipeVisits);
}

export async function saveZoom(on: boolean): Promise<void> {
  prefs.zoom = on;
  applyZoom();
  await setKV('zoom', on);
}

export async function saveKeepScreenOn(on: boolean): Promise<void> {
  prefs.keepScreenOn = on;
  await setKV('keepScreenOn', on);
}
