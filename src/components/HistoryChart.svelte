<script lang="ts">
  import { Chart, LinearScale, LineController, LineElement, PointElement, ScatterController, Tooltip, type TooltipItem } from 'chart.js';
  import { fmtDate, fmtNum } from '../lib/format.ts';
  import type { Metric, Session } from '../lib/history.ts';
  import type { SetValues } from '../lib/types.ts';
  import { prefs } from '../lib/prefs.svelte.ts';
  import { fmtWeight, shownWeight } from '../lib/weight.ts';

  Chart.register(ScatterController, LineController, PointElement, LineElement, LinearScale, Tooltip);

  interface Pt {
    x: number;
    y: number;
    s: Session;
  }

  let {
    sessions,
    metric,
    colors,
    showRanges = true,
  }: { sessions: Session[]; metric: Metric; colors: string[]; showRanges?: boolean } = $props();

  const DAY = 86_400_000;
  const RANGES = [
    { months: 1, label: '1M' },
    { months: 3, label: '3M' },
    { months: 12, label: '1Y' },
    { months: 0, label: 'All' },
  ];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const UNIT = $derived<Record<Metric, string>>({ weight: prefs.weightUnit, reps: 'reps', seconds: 'seconds' });
  const now = Date.now();

  let range = $state(3);
  let canvas = $state<HTMLCanvasElement | undefined>();

  const min = $derived(range ? now - range * 30.44 * DAY : (sessions[0]?.at ?? now) - 3 * DAY);
  const visible = $derived(sessions.filter((s) => s.at >= min));
  const maxSets = $derived(Math.max(1, ...sessions.map((s) => s.sets.length)));
  const allLabels = $derived(
    colors.slice(0, Math.min(maxSets, colors.length)).map((c, i) => ({
      color: c,
      label: i === colors.length - 1 && maxSets > colors.length ? `Set ${i + 1}+` : `Set ${i + 1}`,
    })),
  );

  const val = (s: SetValues) => (metric === 'weight' ? shownWeight(s.weight) : s.reps);

  /**
   * Which set colors show somewhere in the range. A set with the same value as an earlier set on
   * the same day is drawn behind it, so a color that is always covered is left out of the legend.
   */
  const seen = $derived.by(() => {
    const k = colors.length;
    const shown = new Set<number>();
    let covered = false;
    for (const s of visible) {
      s.sets.forEach((st, j) => {
        const hidden = s.sets.slice(0, j).some((e) => val(e) === val(st));
        if (hidden) covered = true;
        else shown.add(Math.min(j, k - 1));
      });
    }
    return { shown, covered };
  });
  const legend = $derived(allLabels.filter((_, i) => seen.shown.has(i)));

  function setText(s: SetValues): string {
    if (metric === 'weight') return `${fmtWeight(s.weight)} ${prefs.weightUnit} × ${fmtNum(s.reps)}`;
    return metric === 'seconds' ? `${fmtNum(s.reps)} s` : `${fmtNum(s.reps)} reps`;
  }

  function tick(v: number): string {
    const d = new Date(v);
    return range === 0 || range >= 12 ? `${MONTHS[d.getMonth()]} '${String(d.getFullYear()).slice(2)}` : `${MONTHS[d.getMonth()]} ${d.getDate()}`;
  }

  $effect(() => {
    if (!canvas || visible.length === 0) return;
    // Chart colors come from the theme; reading prefs.shown redraws the chart when the theme changes.
    void prefs.shown;
    const css = getComputedStyle(document.documentElement);
    const v = (name: string) => css.getPropertyValue(name).trim();
    const k = colors.length;
    const datasets: any[] = [
      {
        type: 'line',
        label: 'Average',
        order: 0,
        data: visible.map((s) => ({ x: s.at, y: s.sets.reduce((a, b) => a + val(b), 0) / s.sets.length, s })),
        borderColor: v('--chart-avg'),
        borderWidth: 2,
        pointRadius: 0,
        pointHitRadius: 0,
        tension: 0,
      },
    ];
    for (let i = 0; i < k; i++) {
      const data: Pt[] = [];
      for (const s of visible) s.sets.forEach((st, j) => Math.min(j, k - 1) === i && data.push({ x: s.at, y: val(st), s }));
      datasets.push({
        type: 'scatter',
        label: allLabels[i]?.label ?? `Set ${i + 1}`,
        order: i + 1,
        data,
        backgroundColor: colors[i],
        borderColor: v('--chart-ring'),
        borderWidth: 1.5,
        pointRadius: visible.length > 40 ? 4 : 5.5,
        pointHoverRadius: 7,
      });
    }
    const chart = new Chart(canvas, {
      type: 'scatter',
      data: { datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        layout: { padding: { top: 8, right: 10 } },
        interaction: { mode: 'nearest', axis: 'x', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: v('--tooltip-bg'),
            borderColor: v('--tooltip-line'),
            borderWidth: 1,
            titleColor: v('--tooltip-title'),
            bodyColor: v('--tooltip-text'),
            displayColors: false,
            filter: (it: TooltipItem<'scatter'>, i: number, arr: TooltipItem<'scatter'>[]) =>
              (it.dataset as any).type !== 'line' && i === arr.findIndex((a) => (a.dataset as any).type !== 'line'),
            callbacks: {
              title: (items: TooltipItem<'scatter'>[]) => (items.length ? fmtDate((items[0].raw as Pt).x, true) : ''),
              label: (c: TooltipItem<'scatter'>) => (c.raw as Pt).s.sets.map((st, i) => `Set ${i + 1}: ${setText(st)}`),
            },
          },
        },
        scales: {
          x: {
            type: 'linear',
            min,
            // A little room on the right so today's dots aren't cut off.
            max: now + (now - min) * 0.03,
            grid: { display: false },
            border: { color: v('--chart-axis') },
            ticks: { color: v('--chart-tick'), font: { size: 10 }, maxTicksLimit: 5, callback: (v) => tick(Number(v)) },
          },
          y: {
            grace: '8%',
            grid: { color: v('--chart-grid') },
            border: { display: false },
            title: { display: true, text: UNIT[metric], color: v('--chart-title'), font: { size: 10 } },
            ticks: { color: v('--chart-tick'), font: { size: 10 }, precision: metric === 'weight' ? 1 : 0, callback: (v) => fmtNum(Number(v)) },
          },
        },
      },
    });
    return () => chart.destroy();
  });
</script>

{#if showRanges}
  <div class="ranges" role="group" aria-label="Time range">
    {#each RANGES as r (r.months)}
      <button class:on={range === r.months} aria-pressed={range === r.months} onclick={() => (range = r.months)}>{r.label}</button>
    {/each}
  </div>
{/if}

<div class="plot">
  {#if sessions.length === 0}
    <p class="empty">No history yet. The chart fills in as you log this exercise.</p>
  {:else if visible.length === 0}
    <p class="empty">Nothing in this range. Last done {fmtDate(sessions[sessions.length - 1].at, true)}.</p>
  {:else}
    <div class="canvas-wrap" role="img" aria-label="History of {UNIT[metric]} by date, one dot per set, with a line through each workout's average">
      <canvas bind:this={canvas} aria-hidden="true"></canvas>
    </div>
  {/if}
</div>

{#if sessions.length > 0}
  <div class="legend">
    {#each legend as l (l.label)}
      <span><i style="background:{l.color}"></i>{l.label}</span>
    {/each}
    <span><i class="line"></i>Average</span>
  </div>
  {#if seen.covered}
    <p class="legend-note">Sets with the same value as an earlier set that day are behind it.</p>
  {/if}
{/if}

<style>
  .ranges {
    display: flex;
    gap: 6px;
    margin-bottom: 6px;
  }
  .ranges button {
    flex: 1;
    background: var(--panel-2);
    border: 1px solid var(--line-2);
    color: var(--text-2);
    border-radius: 8px;
    padding: 5px 0;
    font-size: 0.8rem;
  }
  .ranges button.on {
    background: var(--blue);
    border-color: var(--blue);
    color: #fff;
  }
  .plot {
    position: relative;
    height: 190px;
    background: var(--chart-bg);
    border: 1px solid var(--chart-frame);
    border-radius: 10px;
    padding: 4px;
  }
  .canvas-wrap {
    position: relative;
    height: 100%;
  }
  .empty {
    margin: 0;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 0 20px;
    color: var(--muted);
    font-size: 0.9rem;
  }
  .legend-note {
    margin: 2px 0 0;
    text-align: center;
    font-size: 0.72rem;
    color: var(--muted);
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    font-size: 0.72rem;
    color: var(--muted);
    margin: 6px 2px 0;
  }
  .legend span {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .legend i {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    display: inline-block;
  }
  .legend i.line {
    width: 14px;
    height: 2px;
    border-radius: 0;
    background: var(--chart-avg);
  }
</style>
