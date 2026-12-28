<script lang="ts">
  import { defaultChartViews, kindInfo, MAX_CHART_VIEWS, VIEW_KINDS, viewKey, viewLabel, type ChartView, type ChartViewKind } from '../lib/chartViews.ts';
  import { ask } from '../lib/dialog.svelte.ts';
  import { prefs, saveChartViews } from '../lib/prefs.svelte.ts';

  const views = $derived(prefs.chartViews.views);
  const first = $derived(prefs.chartViews.first);
  const repeated = $derived(new Set(views.map(viewKey)).size < views.length);
  const isDefault = $derived(JSON.stringify(prefs.chartViews) === JSON.stringify(defaultChartViews()));

  const change = (i: number, v: ChartView) => saveChartViews({ views: views.map((x, j) => (j === i ? v : x)), first });
  const setKind = (i: number, kind: ChartViewKind) => change(i, { kind, n: kindInfo(kind).start });

  function remove(i: number) {
    saveChartViews({ views: views.filter((_, j) => j !== i), first: i === first ? 0 : first > i ? first - 1 : first });
  }

  function add() {
    const have = new Set(views.map(viewKey));
    const ideas: ChartView[] = [...defaultChartViews().views, { kind: 'months', n: 6 }];
    saveChartViews({ views: [...views, ideas.find((v) => !have.has(viewKey(v)))!], first });
  }

  async function reset() {
    if (await ask({ title: 'Reset chart views?', message: 'Go back to the original chart views.', ok: 'Reset' })) saveChartViews(defaultChartViews());
  }
</script>

<section class="settings-card">
  <h2>Chart views</h2>
  <p class="muted">The buttons above each history chart. Tap a star to choose the one that opens first.</p>

  {#each views as v, i (i)}
    {@const k = kindInfo(v.kind)}
    <div class="view">
      <button class="star" class:on={i === first} aria-pressed={i === first} aria-label="Open {viewLabel(v)} first" onclick={() => saveChartViews({ views, first: i })}>{i === first ? '★' : '☆'}</button>
      <select aria-label="View {i + 1}" value={v.kind} onchange={(e) => setKind(i, e.currentTarget.value as ChartViewKind)}>
        {#each VIEW_KINDS as o (o.kind)}<option value={o.kind}>{o.label}</option>{/each}
      </select>
      <div class="stepper">
        {#if v.kind !== 'all'}
          <button aria-label="Fewer, {viewLabel(v)}" onclick={() => change(i, { ...v, n: v.n - 1 })} disabled={v.n <= k.min}>−</button>
          <output aria-live="polite">{v.n}</output>
          <button aria-label="More, {viewLabel(v)}" onclick={() => change(i, { ...v, n: v.n + 1 })} disabled={v.n >= k.max}>+</button>
        {/if}
      </div>
      <button class="remove" aria-label="Remove {viewLabel(v)}" onclick={() => remove(i)} disabled={views.length === 1}>✕</button>
    </div>
  {/each}

  {#if repeated}<p class="warn" role="status">⚠ Two of these show the same thing.</p>{/if}

  <button class="btn btn-wide" onclick={add} disabled={views.length >= MAX_CHART_VIEWS}>{views.length >= MAX_CHART_VIEWS ? `${MAX_CHART_VIEWS} is the most that fits` : '+ Add a view'}</button>
  <p class="hint">
    <b>Last</b> shows the most recent times you did an exercise, evenly spaced, with every date. The others show a timeline.{views.length === 1 ? " With only one view, the buttons don't show." : ''}
  </p>
  {#if !isDefault}<button class="btn btn-wide" onclick={reset}>Reset to original views</button>{/if}
</section>

<style>
  .view {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-bottom: 8px;
  }
  .star,
  .remove {
    flex: none;
    width: 34px;
    height: 40px;
    padding: 0;
    background: none;
    border: none;
    color: var(--dim);
    font-size: 1.15rem;
  }
  .star.on {
    color: var(--gold);
  }
  .remove {
    color: var(--red);
    font-size: 1rem;
  }
  select {
    flex: 1;
    min-width: 0;
    height: 40px;
    padding: 0 6px;
    border-radius: 10px;
    border: 1px solid var(--line-2);
    background: var(--panel-2);
    color: var(--text);
  }
  .stepper {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 112px;
  }
  .stepper button {
    width: 40px;
    height: 40px;
    padding: 0;
    border-radius: 10px;
    border: 1px solid var(--line-2);
    background: var(--panel-2);
    color: var(--text);
    font-size: 1.3rem;
  }
  .stepper output {
    width: 32px;
    text-align: center;
    font-weight: 700;
  }
  .warn {
    margin: 0 0 10px;
    font-size: 0.88rem;
    color: var(--warn-text);
  }
</style>
