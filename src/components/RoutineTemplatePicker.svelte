<script lang="ts">
  // Full-screen list of routines, for starting a new routine from a copy of one.
  import { goBack } from '../lib/nav.svelte.ts';
  import type { Exercise, Routine } from '../lib/types.ts';

  let { routines, exercises, onPick }: { routines: Routine[]; exercises: Exercise[]; onPick: (r: Routine) => void } = $props();

  const exById = $derived(new Map(exercises.map((e) => [e.id!, e])));

  function summary(r: Routine): string {
    const names = r.exerciseIds.map((id) => exById.get(id)?.name).filter(Boolean);
    if (!names.length) return 'No exercises';
    return `${names.length} ${names.length === 1 ? 'exercise' : 'exercises'}: ${names.join(', ')}`;
  }
</script>

<div class="picker" role="dialog" aria-modal="true" aria-label="Start from a routine">
  <div class="head">
    <h2>Start from a routine</h2>
    <button class="btn" onclick={goBack}>Cancel</button>
  </div>
  <p class="muted intro">Its exercises are copied into the new routine, ready to change. The original isn't affected.</p>
  {#each routines as r (r.id)}
    <button class="list-row" onclick={() => onPick(r)}>
      <span class="grow">
        <span class="name">{r.name}</span>
        <span class="sub">{summary(r)}</span>
      </span>
      <span class="muted" aria-hidden="true">›</span>
    </button>
  {/each}
</div>

<style>
  .picker {
    position: fixed;
    inset: 0;
    z-index: 500;
    overflow-y: auto;
    background: var(--bg);
    padding: 0 16px calc(env(safe-area-inset-bottom) + 40px);
  }
  .head {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin: 0 -16px 10px;
    padding: calc(env(safe-area-inset-top) + 14px) 16px 10px;
    background: var(--bg);
    border-bottom: 1px solid var(--line);
  }
  h2 {
    margin: 0;
    font-size: 1.2rem;
  }
  .intro {
    font-size: 0.85rem;
    margin: 0 0 12px;
  }
  .name,
  .sub {
    display: block;
  }
  .sub {
    font-size: 0.78rem;
    font-weight: 400;
    color: var(--muted);
    margin-top: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
