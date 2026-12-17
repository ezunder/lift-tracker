<script lang="ts">
  import { goBack } from '../lib/nav.svelte.ts';

  let {
    title,
    backLabel = 'Home',
    onBack = goBack,
  }: { title: string; backLabel?: string; /** Defaults to going back a screen. */ onBack?: () => void } = $props();
</script>

<header class="screen-header">
  <button class="back-link" onclick={onBack}><span aria-hidden="true">‹</span> {backLabel}</button>
  <h1>{title}</h1>
  <span class="spacer" aria-hidden="true"></span>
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
</style>
