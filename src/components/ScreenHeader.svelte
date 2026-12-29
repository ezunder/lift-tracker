<script lang="ts">
  import type { Snippet } from 'svelte';
  import { goBack } from '../lib/nav.svelte.ts';

  let {
    title,
    backLabel = 'Home',
    onBack = goBack,
    action,
    onStep,
  }: {
    title: string;
    backLabel?: string;
    /** Defaults to going back a screen. */
    onBack?: () => void;
    /** A button for the right-hand corner. */
    action?: Snippet;
    /** Shows ‹ and › buttons in the right-hand corner, for the previous (-1) and next (1) item. */
    onStep?: (delta: 1 | -1) => void;
  } = $props();
</script>

<header class="screen-header" class:stepped={onStep}>
  <button class="back-link" onclick={onBack}><span aria-hidden="true">‹</span> {backLabel}</button>
  <h1>{title}</h1>
  <div class="action">
    {#if onStep}
      <div class="steps">
        <button aria-label="Previous" onclick={() => onStep(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
        <button aria-label="Next" onclick={() => onStep(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
      </div>
    {/if}
    {@render action?.()}
  </div>
</header>

<style>
  .screen-header {
    display: grid;
    grid-template-columns: 1fr minmax(0, auto) 1fr;
    gap: 6px;
    align-items: center;
    margin: 4px 0 16px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
  }
  h1 {
    font-size: 1.2rem;
    font-weight: 800;
    letter-spacing: 0.5px;
    margin: 0;
    text-align: center;
  }
  .action {
    justify-self: end;
  }
  .back-link {
    justify-self: start;
    background: none;
    border: none;
    color: var(--blue);
    font-size: 1rem;
    font-weight: 600;
    padding: 10px 8px 10px 0;
    white-space: nowrap;
  }
  .back-link span {
    font-size: 1.4rem;
    line-height: 0;
    vertical-align: -1px;
  }
  /* The arrows take more room than Back, so the title is centered between the two, not on the page. */
  .stepped {
    grid-template-columns: auto minmax(0, 1fr) auto;
  }
  .stepped .back-link {
    padding-right: 0;
  }
  .stepped h1 {
    font-size: min(1.2rem, 5.6vw);
    white-space: nowrap;
  }
  .steps {
    display: flex;
    gap: 6px;
  }
  .steps button {
    position: relative;
    display: grid;
    place-items: center;
    width: 34px;
    height: 32px;
    padding: 0;
    background: var(--panel-2);
    border: 1px solid color-mix(in srgb, var(--muted) 45%, var(--panel-2));
    border-radius: 8px;
    color: var(--text);
  }
  /* Responds to taps a little outside the button too. */
  .steps button::after {
    content: '';
    position: absolute;
    inset: -7px -4px;
  }
  .steps button:active {
    background: var(--panel-3);
  }
  .steps svg {
    width: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
