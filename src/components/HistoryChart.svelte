<script lang="ts">
  import { Chart, LinearScale, LineController, LineElement, PointElement, ScatterController, Tooltip, type TooltipItem } from 'chart.js';
  import { viewLabel, viewMonths, type ChartView } from '../lib/chartViews.ts';
  import { fmtDate, fmtNum } from '../lib/format.ts';
  import { wasDone, type Metric, type Session } from '../lib/history.ts';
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
    /** Workouts with sets, a note or both. */
    sessions,
    metric,
    colors,
    showRanges = true,
  }: { sessions: Session[]; metric: Metric; colors: string[]; showRanges?: boolean } = $props();

  const DAY = 86_400_000;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const UNIT = $derived<Record<Metric, string>>({ weight: prefs.weightUnit, reps: 'reps', seconds: 'seconds' });
  const now = Date.now();

  let chosen = $state(prefs.chartViews.first);
  let canvas = $state<HTMLCanvasElement | undefined>();

  const view = $derived<ChartView>((showRanges && prefs.chartViews.views[chosen]) || { kind: 'months', n: 3 });
  /** "Last X" gives each workout an equal slot instead of its place in time. */
  const even = $derived(view.kind === 'last');
  const range = $derived(viewMonths(view));
  const slots = $derived.by<Session[]>(() => {
    if (!even) return [];
    const done = sessions.filter(wasDone);
    // An exercise with only notes so far shows those.
    return (done.length ? done : sessions.filter((s) => s.note)).slice(-view.n);
  });

  const min = $derived(range ? now - range * 30.44 * DAY : (sessions[0]?.at ?? now) - 3 * DAY);
  const inRange = $derived.by(() => {
    if (!even) return sessions.filter((s) => s.at >= min);
    if (!slots.length) return [];
    // Notes from before the first workout belong only when nothing earlier was left out.
    const from = sessions.find(wasDone) === slots[0] ? 0 : slots[0].at;
    return sessions.filter((s) => slots.includes(s) || (s.note && s.at > from));
  });
  const visible = $derived(inRange.filter(wasDone));
  const noted = $derived(inRange.filter((s) => s.note));
  const lastDone = $derived(sessions.findLast(wasDone));

  // Notes sit in their own strip between the plot and the dates, as elements over the canvas.
  let chart: Chart | undefined;
  /** Where the strip goes, in pixels, and the middle of each note's diamond. */
  let strip = $state.raw<{ left: number; top: number; width: number; xs: number[] } | null>(null);
  /** Notes being read: more than one when they're too close together to tap apart. */
  let reading = $state.raw<Session[]>([]);
  const readingX = $derived(strip && reading.length ? (strip.xs[noted.indexOf(reading[0])] ?? null) : null);

  function readNear(x: number) {
    if (!strip) return;
    const nearest = Math.min(...strip.xs.map((n) => Math.abs(n - x)));
    if (nearest > 24) {
      reading = [];
      return;
    }
    const at = strip.xs.find((n) => Math.abs(n - x) === nearest)!;
    const next = noted.filter((_, i) => Math.abs(strip!.xs[i] - at) < 7);
    reading = next[0] === reading[0] ? [] : next;
    // Only one pop-up at a time.
    chart?.tooltip?.setActiveElements([], { x: 0, y: 0 });
    chart?.setActiveElements([]);
    chart?.update();
  }

  function closeNote(e: MouseEvent) {
    if (reading.length && !(e.target as Element).closest?.('.strip, .pop')) reading = [];
  }
  /** The most sets on any day in the range. The key names them all, even when equal values hide each other. */
  const maxSets = $derived(Math.max(0, ...visible.map((s) => s.sets.length)));
  const legend = $derived(
    colors.slice(0, Math.min(maxSets, colors.length)).map((c, i) => ({
      color: c,
      label: i === colors.length - 1 && maxSets > colors.length ? `Set ${i + 1}+` : `Set ${i + 1}`,
    })),
  );

  /** A workout's place on the x axis. In "Last X", a note from a day it wasn't done goes between its neighbors. */
  function xOf(s: Session): number {
    if (!even) return s.at;
    const i = slots.indexOf(s);
    return i >= 0 ? i + 0.5 : slots.filter((o) => o.at < s.at).length;
  }

  /** "Last X" dates: the day under each workout, and each month once below its days. */
  function drawDates(c: Chart, top: number, dayColor: string, monthColor: string, lineColor: string) {
    const { ctx } = c;
    const px = (n: number) => c.scales.x.getPixelForValue(n);
    const thisYear = new Date(now).getFullYear();
    ctx.save();
    ctx.font = `10px ${Chart.defaults.font.family}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let from = 0;
    slots.forEach((s, i) => {
      const d = new Date(s.at);
      ctx.fillStyle = dayColor;
      ctx.fillText(String(d.getDate()), px(i + 0.5), top);
      const next = slots[i + 1] && new Date(slots[i + 1].at);
      if (next && next.getMonth() === d.getMonth() && next.getFullYear() === d.getFullYear()) return;
      const [left, right] = [px(from) + 2, px(i + 1) - 2];
      ctx.fillStyle = lineColor;
      ctx.fillRect(left, top + 12, right - left, 1);
      const month = MONTHS[d.getMonth()];
      const withYear = `${month} '${String(d.getFullYear()).slice(2)}`;
      ctx.fillStyle = monthColor;
      ctx.fillText(d.getFullYear() !== thisYear && ctx.measureText(withYear).width <= right - left ? withYear : month, (left + right) / 2, top + 16);
      from = i + 1;
    });
    ctx.restore();
  }

  const val = (s: SetValues) => (metric === 'weight' ? shownWeight(s.weight) : s.reps);

  function setText(s: SetValues): string {
    if (metric === 'weight') return `${fmtWeight(s.weight)} ${prefs.weightUnit} × ${fmtNum(s.reps)}`;
    return metric === 'seconds' ? `${fmtNum(s.reps)} s` : `${fmtNum(s.reps)} reps`;
  }

  function tick(v: number): string {
    const d = new Date(v);
    return range === 0 || range >= 12 ? `${MONTHS[d.getMonth()]} '${String(d.getFullYear()).slice(2)}` : `${MONTHS[d.getMonth()]} ${d.getDate()}`;
  }

  $effect(() => {
    if (!canvas || inRange.length === 0) return;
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
        data: visible.map((s) => ({ x: xOf(s), y: s.sets.reduce((a, b) => a + val(b), 0) / s.sets.length, s })),
        borderColor: v('--chart-avg'),
        borderWidth: 2,
        pointRadius: 0,
        pointHitRadius: 0,
        tension: 0,
      },
    ];
    for (let i = 0; i < k; i++) {
      const data: Pt[] = [];
      for (const s of visible) s.sets.forEach((st, j) => Math.min(j, k - 1) === i && data.push({ x: xOf(s), y: val(st), s }));
      datasets.push({
        type: 'scatter',
        label: legend[i]?.label ?? `Set ${i + 1}`,
        order: i + 1,
        data,
        backgroundColor: colors[i],
        borderColor: v('--chart-ring'),
        borderWidth: 1.5,
        pointRadius: visible.length > 40 ? 4 : 5.5,
        pointHoverRadius: 7,
      });
    }
    const marks = noted.map(xOf);
    const none = visible.length === 0;
    chart = new Chart(canvas, {
      type: 'scatter',
      data: { datasets },
      plugins: [
        {
          id: 'noteStrip',
          afterLayout: (c) => {
            const { left, right, bottom } = c.chartArea;
            strip = marks.length ? { left, top: bottom + 2, width: right - left, xs: marks.map((t) => c.scales.x.getPixelForValue(t) - left) } : null;
          },
          afterDraw: (c) => {
            if (even) drawDates(c, c.chartArea.bottom + (marks.length ? 22 : 6), v('--text-2'), v('--chart-tick'), v('--chart-axis'));
          },
        },
      ],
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
              title: (items: TooltipItem<'scatter'>[]) => (items.length ? fmtDate((items[0].raw as Pt).s.at, true) : ''),
              label: (c: TooltipItem<'scatter'>) => (c.raw as Pt).s.sets.map((st, i) => `Set ${i + 1}: ${setText(st)}`),
            },
          },
        },
        scales: {
          x: {
            type: 'linear',
            min: even ? 0 : min,
            // A little room on the right so today's dots aren't cut off.
            max: even ? slots.length : now + (now - min) * 0.03,
            // Room for the two rows of dates, which drawDates adds.
            afterFit: (s) => {
              if (even) s.height = marks.length ? 48 : 32;
            },
            // The invisible tick marks push the dates down to make room for the note strip.
            grid: { display: false, tickLength: marks.length ? 20 : 8 },
            border: { color: v('--chart-axis') },
            ticks: { display: !even, color: v('--chart-tick'), font: { size: 10 }, maxTicksLimit: 5, callback: (v) => tick(Number(v)) },
          },
          y: {
            grace: '8%',
            grid: { color: v('--chart-grid') },
            border: { display: false },
            title: { display: !none, text: UNIT[metric], color: v('--chart-title'), font: { size: 10 } },
            ticks: { display: !none, color: v('--chart-tick'), font: { size: 10 }, precision: metric === 'weight' ? 1 : 0, callback: (v) => fmtNum(Number(v)) },
          },
        },
      },
    });
    const made = chart;
    return () => made.destroy();
  });
</script>

<svelte:window onclick={closeNote} />

{#if showRanges && prefs.chartViews.views.length > 1}
  <div class="ranges" role="group" aria-label="Chart view">
    {#each prefs.chartViews.views as r, i (i)}
      <button class:on={chosen === i} aria-pressed={chosen === i} onclick={() => {
          reading = [];
          chosen = i;
        }}>{viewLabel(r)}</button>
    {/each}
  </div>
{/if}

<div class="plot" class:with-notes={noted.length > 0} class:even={even && slots.length > 0}>
  {#if sessions.length === 0}
    <p class="empty">No history yet. The chart fills in as you log this exercise.</p>
  {:else if inRange.length === 0}
    <p class="empty">{even ? 'Not done yet.' : 'Nothing in this range.'}{#if lastDone}&nbsp;Last done {fmtDate(lastDone.at, true)}.{/if}</p>
  {:else}
    <div class="canvas-wrap" role="img" aria-label="History of {UNIT[metric]} by date, one dot per set, with a line through each workout's average">
      <canvas bind:this={canvas} aria-hidden="true"></canvas>
    </div>
    {#if strip && noted.length}
      <!-- A tap anywhere in the strip reads the nearest note; the buttons are for keyboards and screen readers. -->
      <div
        class="strip"
        role="presentation"
        style="left:{strip.left + 4}px; top:{strip.top + 4}px; width:{strip.width}px"
        onclick={(e) => e.detail > 0 && readNear(e.clientX - e.currentTarget.getBoundingClientRect().left)}
      >
        {#each noted as s, i (s.workoutId)}
          <button
            class="mark"
            class:on={reading.includes(s)}
            style="left:{strip.xs[i]}px"
            aria-label="Note from {fmtDate(s.at)}"
            onclick={(e) => e.detail === 0 && readNear(strip!.xs[i])}
          ></button>
        {/each}
      </div>
      {#if readingX != null}
        {@const right = readingX > strip.width / 2}
        <div class="pop" role="status" style="bottom:calc(100% - {strip.top}px); {right ? 'right' : 'left'}:{Math.max(4, (right ? strip.width - readingX : readingX + strip.left) - 16)}px">
          {#each reading as s (s.workoutId)}
            <div><b>{fmtDate(s.at)}</b>{s.note!.text}</div>
          {/each}
        </div>
      {/if}
    {/if}
  {/if}
</div>

{#if sessions.length > 0}
  <div class="legend">
    {#each legend as l (l.label)}
      <span><i style="background:{l.color}"></i>{l.label}</span>
    {/each}
    {#if visible.length}<span><i class="line"></i>Average</span>{/if}
    {#if noted.length}<span><i class="diamond"></i>Note</span>{/if}
  </div>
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
    white-space: nowrap;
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
  .plot.with-notes {
    height: 203px;
  }
  .plot.even {
    height: 202px;
  }
  .plot.even.with-notes {
    height: 218px;
  }
  .strip {
    position: absolute;
    height: 17px;
    border-radius: 4px;
    background: color-mix(in srgb, var(--note) 10%, transparent);
    cursor: pointer;
  }
  /* Taps just above and below the strip count too, since it's thin. */
  .strip::before {
    content: '';
    position: absolute;
    inset: -10px 0;
  }
  .mark {
    position: absolute;
    top: 50%;
    width: 11px;
    height: 11px;
    padding: 0;
    transform: translate(-50%, -50%) rotate(45deg);
    background: var(--note);
    border: 1.5px solid var(--chart-bg);
    border-radius: 1px;
    /* Taps go to the strip, which finds the nearest one. */
    pointer-events: none;
  }
  .mark.on {
    background: var(--text);
    border-color: var(--note);
  }
  .pop {
    position: absolute;
    z-index: 5;
    max-width: 78%;
    max-height: 150px;
    overflow-y: auto;
    padding: 7px 11px;
    background: var(--tooltip-bg);
    border: 1px solid var(--note);
    border-radius: 9px;
    color: var(--tooltip-text);
    font-size: 0.86rem;
    line-height: 1.35;
    white-space: pre-line;
    overflow-wrap: anywhere;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
  }
  .pop b {
    display: block;
    color: var(--note);
    font-size: 0.76rem;
  }
  .pop div + div {
    margin-top: 6px;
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
  .legend i.diamond {
    border-radius: 1px;
    transform: rotate(45deg);
    background: var(--note);
  }
  .legend i.line {
    width: 14px;
    height: 2px;
    border-radius: 0;
    background: var(--chart-avg);
  }
</style>
