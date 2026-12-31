<script lang="ts">
  // "View Details" for the exercises of a routine: swipe to go through them in order.
  import { untrack } from 'svelte';
  import { Swipe } from '../lib/swipe.svelte.ts';
  import type { Exercise } from '../lib/types.ts';
  import ExerciseGuide from './ExerciseGuide.svelte';
  import ScreenHeader from './ScreenHeader.svelte';

  let { exercises, first, backLabel }: { exercises: Exercise[]; first: number; backLabel: string } = $props();

  let index = $state(untrack(() => first));
  const current = $derived(exercises[index]);
  let pageEl = $state<HTMLElement>();

  function step(delta: 1 | -1) {
    const to = (index + delta + exercises.length) % exercises.length;
    if (to === index) return;
    swipe.direction = delta;
    index = to;
    pageEl?.scrollTo(0, 0);
  }
  const swipe = new Swipe(step);

  /** Zoomed in with two fingers: moving sideways looks around the page, so it doesn't swipe. */
  let zoomed = $state(false);
  $effect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const check = () => (zoomed = view.scale > 1.01);
    check();
    view.addEventListener('resize', check);
    return () => view.removeEventListener('resize', check);
  });

  function onKey(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    swipe.slide(0);
    step(e.key === 'ArrowLeft' ? -1 : 1);
  }
</script>

<svelte:window onkeydown={onKey} />

{#snippet place()}<span class="muted place">{index + 1} of {exercises.length}</span>{/snippet}

<div
  class="page"
  class:zoomed
  role="dialog"
  aria-modal="true"
  tabindex="-1"
  aria-label="View details for {current.name}"
  bind:this={pageEl}
  ontouchstart={(e) => !zoomed && swipe.start(e)}
  ontouchmove={swipe.move}
  ontouchend={swipe.end}
  ontouchcancel={swipe.cancel}
>
  <div class="screen">
    <ScreenHeader title="VIEW DETAILS" {backLabel} action={place} />
    <div class="sheets">
      {#key index}
        <div class="sheet" class:dragging={swipe.dragging} style:transform={swipe.style} in:swipe.into out:swipe.out>
          <h2>{current.name}</h2>
          <ExerciseGuide exercise={current} />
        </div>
      {/key}
    </div>
  </div>
</div>

<style>
  .page {
    position: fixed;
    inset: 0;
    z-index: 60;
    padding-top: env(safe-area-inset-top);
    padding-bottom: env(safe-area-inset-bottom);
    overflow-y: auto;
    overscroll-behavior: contain;
    background: var(--bg);
    touch-action: pan-y pinch-zoom;
    outline: none;
  }
  .page.zoomed {
    touch-action: auto;
  }
  .place {
    font-size: 0.85rem;
    white-space: nowrap;
  }
  /* Out to both edges of the screen. The old and new page share one spot while they slide. */
  .sheets {
    display: grid;
    margin-inline: -14px;
    overflow: clip;
  }
  .sheet {
    grid-area: 1 / 1;
    min-width: 0;
    padding-inline: 14px;
    transition: transform 0.2s ease-out;
  }
  .sheet.dragging {
    transition: none;
  }
  h2 {
    margin: 0 0 8px;
    font-size: 1.6rem;
    line-height: 1.15;
    text-align: center;
    color: var(--green-text);
  }
</style>
