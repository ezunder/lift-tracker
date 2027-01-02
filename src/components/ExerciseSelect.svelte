<script lang="ts">
  // "+ Add exercise" button that opens a full-screen, searchable list of exercises, with the same
  // search box and orders as the exercise browser. Several can be added before closing.
  import { fmtDate } from '../lib/format.ts';
  import { lastDoneByExercise } from '../lib/history.ts';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import { organize } from '../lib/organize.ts';
  import { prefs, saveSort } from '../lib/prefs.svelte.ts';
  import type { Exercise } from '../lib/types.ts';
  import SortControls from './SortControls.svelte';

  let {
    exercises,
    onAdd,
    label = '+ Add exercise',
    pickOne = false,
  }: { exercises: Exercise[]; onAdd: (id: number) => void; label?: string; /** A small button, and a list that closes once one is chosen. */ pickOne?: boolean } = $props();

  let open = $state(false);
  let search = $state('');
  let last = $state(new Map<number, number>());
  /** How many times each exercise was added while the list was open. */
  let added = $state<Record<number, number>>({});

  const sections = $derived(organize(exercises.filter((ex) => !ex.hidden), prefs.singleSort, search, last));
  const addedCount = $derived(Object.values(added).reduce((a, b) => a + b, 0));

  async function show() {
    search = '';
    added = {};
    open = true;
    openLayer(() => (open = false));
    last = await lastDoneByExercise();
  }

  async function add(ex: Exercise) {
    if (pickOne) {
      await goBack();
      onAdd(ex.id!);
      return;
    }
    onAdd(ex.id!);
    added[ex.id!] = (added[ex.id!] ?? 0) + 1;
  }
</script>

<button class={pickOne ? 'btn btn-primary' : 'btn btn-wide add-btn'} onclick={show}>{label}</button>

{#if open}
  <div class="picker" role="dialog" aria-modal="true" aria-label={pickOne ? 'Choose an exercise' : 'Add exercises'}>
    <div class="head">
      <h2>{pickOne ? 'Choose an exercise' : 'Add exercises'}</h2>
      <button class="btn btn-primary" onclick={goBack}>{pickOne ? 'Cancel' : addedCount ? `Done (${addedCount} added)` : 'Done'}</button>
    </div>
    <SortControls bind:search sort={prefs.singleSort} onSort={(s) => saveSort('singleSort', s)} />
    {#each sections as sec (sec.name)}
      {#if sec.name}<h3 class="group-title">{sec.name}</h3>{/if}
      {#each sec.list as ex (ex.id)}
        {@const t = last.get(ex.id!)}
        <button class="list-row" class:added={added[ex.id!]} onclick={() => add(ex)}>
          <span class="grow">
            <span class="name">{ex.name}</span>
            {#if !sec.name}
              <span class="sub">{prefs.singleSort === 'recent' ? `${ex.muscleGroup} · ${t ? fmtDate(t) : 'not yet'}` : ex.muscleGroup}</span>
            {/if}
          </span>
          {#if added[ex.id!]}
            <span class="check">✓ Added{added[ex.id!] > 1 ? ` ×${added[ex.id!]}` : ''}</span>
          {:else}
            <span class="plus" aria-hidden="true">{pickOne ? '›' : '+'}</span>
          {/if}
        </button>
      {/each}
    {:else}
      <p class="muted center">No exercises match "{search.trim()}".</p>
    {/each}
  </div>
{/if}

<style>
  .add-btn {
    padding: 12px;
    border-style: dashed;
    color: var(--blue);
    font-weight: 700;
  }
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
    margin: 0 -16px 12px;
    padding: calc(env(safe-area-inset-top) + 14px) 16px 10px;
    background: var(--bg);
    border-bottom: 1px solid var(--line);
  }
  h2 {
    margin: 0;
    font-size: 1.2rem;
  }
  .name,
  .sub {
    display: block;
  }
  .sub {
    font-size: 0.75rem;
    font-weight: 400;
    color: var(--muted);
    margin-top: 1px;
  }
  .plus {
    color: var(--blue);
    font-size: 1.4rem;
    font-weight: 700;
    line-height: 1;
  }
  .check {
    color: var(--green-text);
    font-size: 0.85rem;
    font-weight: 700;
    white-space: nowrap;
  }
  .list-row.added {
    border-color: var(--green);
  }
  .center {
    text-align: center;
    margin-top: 30px;
  }
</style>
