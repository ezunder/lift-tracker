<script lang="ts">
  import { onMount } from 'svelte';
  import { lastDoneByExercise } from '../lib/history.ts';
  import { organize } from '../lib/organize.ts';
  import { prefs, saveSort } from '../lib/prefs.svelte.ts';
  import type { Exercise } from '../lib/types.ts';
  import SortControls from './SortControls.svelte';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import ExerciseEditor from './ExerciseEditor.svelte';
  import ScreenHeader from './ScreenHeader.svelte';

  let { exercises, onChanged }: { exercises: Exercise[]; onChanged: () => Promise<void> } = $props();

  let editing = $state<Exercise | 'new' | null>(null);
  let search = $state('');
  let showHidden = $state(false);

  const editingId = $derived(editing && editing !== 'new' ? editing.id : null);
  const hiddenCount =$derived(exercises.filter((e) => e.hidden).length);
  let last = $state(new Map<number, number>());
  onMount(async () => {
    last = await lastDoneByExercise();
  });
  const groups = $derived(organize(exercises.filter((ex) => showHidden || !ex.hidden), prefs.exercisesSort, search, last));
  const allGroups = $derived([...new Set(exercises.map((e) => e.muscleGroup).filter(Boolean))].sort());

  function open(item: Exercise | 'new') {
    editing = item;
    window.scrollTo({ top: 0 });
    openLayer(() => {
      editing = null;
      window.scrollTo({ top: 0 });
    });
  }

  async function closeEditor(changed: boolean) {
    if (changed) await onChanged();
    goBack();
  }
</script>

{#if editing}
  <ExerciseEditor
    exercise={editing === 'new' ? null : editing}
    groups={allGroups}
    otherNames={exercises.filter((e) => e.id !== editingId).map((e) => e.name)}
    onClose={closeEditor}
  />
{:else}
  <div class="screen with-tabs">
    <ScreenHeader title="EXERCISES" />
    <button class="btn btn-primary btn-wide new" onclick={() => open('new')}>+ New exercise</button>
    <SortControls bind:search sort={prefs.exercisesSort} onSort={(s) => saveSort('exercisesSort', s)} />
    {#if hiddenCount > 0}
      <label class="show-hidden">
        <input type="checkbox" bind:checked={showHidden} /> Show {hiddenCount} hidden
      </label>
    {/if}

    {#each groups as g (g.name)}
      {#if g.name}<h2 class="group-title">{g.name}</h2>{/if}
      {#each g.list as ex (ex.id)}
        <button class="list-row" onclick={() => open(ex)}>
          <span class="grow">
            <span class="name">{ex.name}</span>
            {#if !g.name}<span class="sub">{ex.muscleGroup}</span>{/if}
          </span>
          {#if ex.usesWeight === false}<span class="badge">no weight</span>{/if}
          {#if ex.measure === 'seconds'}<span class="badge">seconds</span>{/if}
          {#if ex.hidden}<span class="badge">hidden</span>{/if}
          <span class="muted" aria-hidden="true">›</span>
        </button>
      {/each}
    {:else}
      <p class="muted" style="text-align:center;margin-top:30px">
        {search ? 'No exercises match your search.' : 'No exercises yet. Tap "+ New" to add one.'}
      </p>
    {/each}
  </div>
{/if}

<style>
  .new {
    margin-bottom: 12px;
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
  .show-hidden {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.9rem;
    color: var(--muted);
    margin: 4px 2px 0;
  }
</style>
