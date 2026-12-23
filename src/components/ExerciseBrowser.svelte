<script lang="ts">
  import { tick } from 'svelte';
  import { hasMuscles, musclesText } from '../lib/muscles.ts';
  import { organize } from '../lib/organize.ts';
  import type { Exercise } from '../lib/types.ts';
  import BodyDiagram from './BodyDiagram.svelte';
  import ScreenHeader from './ScreenHeader.svelte';

  let { exercises }: { exercises: Exercise[] } = $props();

  const sections = $derived(organize(exercises.filter((ex) => !ex.hidden), 'group', '', new Map()));
  const order = $derived(sections.flatMap((s) => s.list));
  let index = $state(0);
  const current = $derived(order[index]);
  let listEl = $state<HTMLElement>();

  /** Previous or next exercise, going round from the last to the first. */
  async function step(delta: number) {
    index = (index + delta + order.length) % order.length;
    await tick();
    listEl?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }

  // A sideways swipe on the figure changes the exercise.
  let from: { x: number; y: number } | null = null;
  function touchStart(e: TouchEvent) {
    from = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }
  function touchEnd(e: TouchEvent) {
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from.x;
    const dy = e.changedTouches[0].clientY - from.y;
    from = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  }
</script>

<div class="screen browser">
  <ScreenHeader title="EXERCISES" />

  {#if current}
    <div class="switcher">
      <button class="btn arrow" aria-label="Previous exercise" onclick={() => step(-1)}>‹</button>
      <div class="now" aria-live="polite">
        <h2>{current.name}</h2>
        <span class="muted">{index + 1} of {order.length}</span>
      </div>
      <button class="btn arrow" aria-label="Next exercise" onclick={() => step(1)}>›</button>
    </div>

    <div class="figure" role="presentation" ontouchstart={touchStart} ontouchend={touchEnd} ontouchcancel={() => (from = null)}>
      <BodyDiagram primary={current.primaryMuscles} secondary={current.secondaryMuscles} labels />
    </div>

    <div class="muscles">
      {#if hasMuscles(current)}
        {#if current.primaryMuscles?.length}
          <p><span class="swatch primary"></span><strong>Primary:</strong> {musclesText(current.primaryMuscles)}</p>
        {/if}
        {#if current.secondaryMuscles?.length}
          <p><span class="swatch secondary"></span><strong>Secondary:</strong> {musclesText(current.secondaryMuscles)}</p>
        {/if}
      {:else}
        <p class="muted">No muscles chosen yet. Pick them in Settings, under Exercises.</p>
      {/if}
    </div>

    <div class="list" bind:this={listEl}>
      {#each sections as sec (sec.name)}
        <h3 class="group-title">{sec.name}</h3>
        {#each sec.list as ex (ex.id)}
          <button class="list-row" class:on={ex === current} aria-current={ex === current ? 'true' : undefined} onclick={() => (index = order.indexOf(ex))}>
            {ex.name}
          </button>
        {/each}
      {/each}
    </div>
  {:else}
    <p class="muted">No exercises to show. Add some in Settings, under Exercises.</p>
  {/if}
</div>

<style>
  /* Fills the phone's screen: the figure stays put and only the list scrolls. */
  .browser {
    display: flex;
    flex-direction: column;
    height: calc(100dvh - env(safe-area-inset-top));
    min-height: 520px;
    padding-bottom: 0;
  }
  .switcher {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .now {
    flex: 1;
    min-width: 0;
    text-align: center;
  }
  .now h2 {
    margin: 0;
    font-size: 1.3rem;
    line-height: 1.15;
    color: var(--green-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .now span {
    font-size: 0.8rem;
  }
  .arrow {
    flex: none;
    width: 48px;
    height: 48px;
    padding: 0;
    font-size: 1.7rem;
    line-height: 1;
  }
  .figure {
    flex: none;
    height: 40dvh;
    min-height: 220px;
    margin: 8px 0 6px;
    touch-action: pan-y;
  }
  /* Room for three lines, so the list doesn't jump between exercises. */
  .muscles {
    flex: none;
    min-height: 66px;
    font-size: 0.92rem;
    line-height: 20px;
    color: var(--text-2);
  }
  .muscles p {
    margin: 0 0 3px;
  }
  .swatch {
    display: inline-block;
    width: 12px;
    height: 12px;
    border-radius: 3px;
    margin-right: 8px;
    vertical-align: -1px;
  }
  .swatch.primary {
    background: var(--muscle-primary);
  }
  .swatch.secondary {
    background: var(--muscle-secondary);
  }
  .list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    border-top: 1px solid var(--line-2);
    padding-bottom: calc(16px + env(safe-area-inset-bottom));
  }
  .list-row {
    scroll-margin: 44px 0 8px; /* keeps the group heading above it in view */
  }
  .list-row.on {
    border-color: var(--blue);
    background: var(--info-bg);
  }
</style>
