// The views offered above each history chart. Chosen in Settings > Appearance.

export type ChartViewKind = 'last' | 'months' | 'years' | 'all';

export interface ChartView {
  kind: ChartViewKind;
  /** How many times, months or years. 0 for "all". */
  n: number;
}

export interface ChartViews {
  views: ChartView[];
  /** Index of the view a chart opens with. */
  first: number;
}

export const MAX_CHART_VIEWS = 5;
/** "last" stops at 10 so every date fits on a small phone. */
export const VIEW_KINDS: { kind: ChartViewKind; label: string; min: number; max: number; start: number }[] = [
  { kind: 'last', label: 'Last', min: 2, max: 10, start: 10 },
  { kind: 'months', label: 'Months', min: 1, max: 24, start: 3 },
  { kind: 'years', label: 'Years', min: 1, max: 10, start: 1 },
  { kind: 'all', label: 'All', min: 0, max: 0, start: 0 },
];
export const kindInfo = (kind: ChartViewKind) => VIEW_KINDS.find((k) => k.kind === kind)!;

export const defaultChartViews = (): ChartViews => ({
  views: [
    { kind: 'last', n: 10 },
    { kind: 'months', n: 1 },
    { kind: 'months', n: 3 },
    { kind: 'years', n: 1 },
    { kind: 'all', n: 0 },
  ],
  first: 0,
});

export function viewLabel(v: ChartView): string {
  if (v.kind === 'last') return `Last ${v.n}`;
  return v.kind === 'months' ? `${v.n}M` : v.kind === 'years' ? `${v.n}Y` : 'All';
}

/** Months shown by a timeline view; 0 for everything. */
export const viewMonths = (v: ChartView) => (v.kind === 'years' ? v.n * 12 : v.kind === 'months' ? v.n : 0);

/** Equal for views that show the same thing, such as 12 months and 1 year. */
export const viewKey = (v: ChartView) => (v.kind === 'last' ? `last${v.n}` : `m${viewMonths(v)}`);

/** Saved settings, repaired if they came from an edited or newer backup. */
export function readChartViews(saved: unknown): ChartViews {
  const s = saved as Partial<ChartViews> | undefined;
  if (!Array.isArray(s?.views)) return defaultChartViews();
  const views = s.views.slice(0, MAX_CHART_VIEWS).flatMap((v): ChartView[] => {
    const k = VIEW_KINDS.find((x) => x.kind === v?.kind);
    if (!k) return [];
    const n = Math.round(Number(v.n));
    return [{ kind: k.kind, n: Number.isFinite(n) ? Math.min(k.max, Math.max(k.min, n)) : k.start }];
  });
  if (views.length === 0) return defaultChartViews();
  return { views, first: Number.isInteger(s.first) && views[s.first!] ? s.first! : 0 };
}
