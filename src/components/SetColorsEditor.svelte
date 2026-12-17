<script lang="ts">
  import { ask } from '../lib/dialog.svelte.ts';
  import HistoryChart from './HistoryChart.svelte';
  import { prefs, saveSetColors } from '../lib/prefs.svelte.ts';
  import { DEFAULT_SET_COLORS, EXTRA_SET_COLORS, MAX_SET_COLORS, colorWarnings, textOn } from '../lib/settings.ts';
  import type { Session } from '../lib/history.ts';

  const colors = $derived(prefs.setColors);
  const warnings = $derived(colorWarnings(colors, prefs.shown));
  const isDefault = $derived(colors.join() === DEFAULT_SET_COLORS.join());

  // A made-up history for the preview: one more set than there are colors,
  // with slightly different weights so every color shows.
  const DAY = 86_400_000;
  const sample = $derived.by<Session[]>(() => {
    const n = colors.length + 1;
    const out: Session[] = [];
    for (let w = 0; w < 10; w++) {
      const base = 20 + w * 1.5;
      out.push({
        workoutId: w,
        at: Date.now() - (60 - w * 6) * DAY,
        sets: Array.from({ length: n }, (_, i) => ({ weight: base - i * 1.5, reps: 12 })),
      });
    }
    return out;
  });

  function setCount(n: number) {
    const next = colors.slice(0, n);
    const pool = [...DEFAULT_SET_COLORS, ...EXTRA_SET_COLORS];
    while (next.length < n) next.push(pool.find((c) => !next.includes(c)) ?? '#ffffff');
    saveSetColors(next);
  }

  function setOne(i: number, value: string) {
    const next = [...colors];
    next[i] = value;
    saveSetColors(next);
  }

  async function reset() {
    if (await ask({ title: 'Reset set colors?', message: 'Go back to the original set colors.', ok: 'Reset' })) saveSetColors([...DEFAULT_SET_COLORS]);
  }

  const label = (i: number) => (i === colors.length - 1 && colors.length > 1 ? `Set ${i + 1}+` : `Set ${i + 1}`);
</script>

<section class="settings-card">
  <h2>Set colors</h2>
  <p class="muted">Used for the set numbers during a workout and the dots on history charts. Tap a color to change it.</p>

  <div class="count">
    <span>How many colors</span>
    <div class="stepper">
      <button aria-label="Fewer colors" onclick={() => setCount(colors.length - 1)} disabled={colors.length <= 1}>−</button>
      <output aria-live="polite">{colors.length}</output>
      <button aria-label="More colors" onclick={() => setCount(colors.length + 1)} disabled={colors.length >= MAX_SET_COLORS}>+</button>
    </div>
  </div>
  <p class="hint">Sets after the last one share its color.</p>

  <div class="swatches">
    {#each colors as c, i (i)}
      <label class="swatch">
        <span class="chip" style="background:{c}; color:{textOn(c)}">{i + 1}{i === colors.length - 1 && colors.length > 1 ? '+' : ''}</span>
        <span class="name">{label(i)}</span>
        <input type="color" value={c} aria-label="{label(i)} color" onchange={(e) => setOne(i, e.currentTarget.value)} />
      </label>
    {/each}
  </div>

  {#if warnings.length}
    <ul class="warnings" role="status">
      {#each warnings as w (w)}<li>⚠ {w}</li>{/each}
    </ul>
  {/if}

  <div class="preview" aria-label="Sample chart with these colors">
    <HistoryChart sessions={sample} metric="weight" {colors} showRanges={false} />
  </div>

  <button class="btn btn-wide" onclick={reset} disabled={isDefault}>Reset to original colors</button>
</section>

<style>
  .count {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .stepper {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .stepper button {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    border: 1px solid var(--line-2);
    background: var(--panel-2);
    color: var(--text);
    font-size: 1.3rem;
  }
  .stepper button:disabled {
    opacity: 0.35;
  }
  .stepper output {
    min-width: 32px;
    text-align: center;
    font-weight: 700;
    font-size: 1.1rem;
  }
  .count + .hint {
    margin: 4px 0 12px;
  }
  .swatches {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(52px, 1fr));
    gap: 8px 4px;
    margin-bottom: 12px;
  }
  .swatch {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    cursor: pointer;
  }
  .chip {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: 2px solid var(--panel);
    box-shadow: 0 0 0 1px var(--line-2);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
  }
  .name {
    font-size: 0.75rem;
    color: var(--muted);
  }
  /* The real color input sits invisibly over the chip so tapping the chip opens the picker. */
  .swatch input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
  .swatch:focus-within .chip {
    outline: 2px solid var(--cyan);
    outline-offset: 2px;
  }
  .warnings {
    list-style: none;
    padding: 8px 12px;
    margin: 0 0 12px;
    background: var(--warn-bg);
    border: 1px solid var(--warn-line);
    border-radius: 10px;
    color: var(--warn-text);
    font-size: 0.88rem;
    line-height: 1.5;
  }
  .preview {
    margin-bottom: 12px;
  }
</style>
