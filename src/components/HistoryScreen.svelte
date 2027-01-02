<script lang="ts">
  import { onMount } from 'svelte';
  import { loadWorkouts, type WorkoutWithEntries } from '../lib/edit.ts';
  import { fmtDate } from '../lib/format.ts';
  import { wasDone } from '../lib/history.ts';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import { organize } from '../lib/organize.ts';
  import { prefs, saveSort } from '../lib/prefs.svelte.ts';
  import type { Exercise } from '../lib/types.ts';
  import ExerciseHistory from './ExerciseHistory.svelte';
  import ExerciseSelect from './ExerciseSelect.svelte';
  import ScreenHeader from './ScreenHeader.svelte';
  import SortControls from './SortControls.svelte';

  let { exercises }: { exercises: Exercise[] } = $props();

  let data = $state<WorkoutWithEntries[] | null>(null);
  let viewing = $state<Exercise | null>(null);
  /** Viewing it to add a past entry, which also works for an exercise that isn't in the list yet. */
  let adding = $state(false);
  let search = $state('');

  /** Per exercise: how many workouts it was done in, and the date of the latest entry. */
  const stats = $derived.by(() => {
    const m = new Map<number, { count: number; last: number }>();
    for (const w of data ?? []) {
      for (const e of w.entries) {
        const s = m.get(e.exerciseId) ?? { count: 0, last: 0 };
        if (wasDone(e)) s.count++;
        s.last = Math.max(s.last, e.at);
        m.set(e.exerciseId, s);
      }
    }
    return m;
  });

  const sections = $derived(
    organize(
      exercises.filter((ex) => stats.has(ex.id!)),
      prefs.historySort,
      search,
      new Map([...stats].map(([id, s]) => [id, s.last])),
    ),
  );

  async function load() {
    data = await loadWorkouts();
  }

  onMount(load);

  function openExercise(ex: Exercise, add = false) {
    adding = add;
    viewing = ex;
    window.scrollTo({ top: 0 });
    openLayer(() => (viewing = null));
  }
</script>

{#if viewing}
  <ExerciseHistory exercise={viewing} startAdding={adding} onBack={goBack} onChanged={load} />
{:else}
  <div class="screen">
    <ScreenHeader title="HISTORY">
      {#snippet action()}
        <ExerciseSelect
          {exercises}
          pickOne
          label="+ Add"
          onAdd={(id) => {
            const ex = exercises.find((e) => e.id === id);
            if (ex) openExercise(ex, true);
          }}
        />
      {/snippet}
    </ScreenHeader>

    {#if data === null}
      <p class="muted center">Loading…</p>
    {:else if stats.size === 0}
      <p class="muted center">No workouts yet. They'll show here once you log some.</p>
    {:else}
      <SortControls bind:search sort={prefs.historySort} onSort={(s) => saveSort('historySort', s)} />

      {#each sections as sec (sec.name)}
        {#if sec.name}<h2 class="group-title">{sec.name}</h2>{/if}
        {#each sec.list as ex (ex.id)}
          {@const s = stats.get(ex.id!)!}
          <button class="list-row" onclick={() => openExercise(ex)}>
            <span class="grow">
              <span class="name">{ex.name}</span>
              {#if !sec.name && ex.muscleGroup}<span class="group">{ex.muscleGroup}</span>{/if}
            </span>
            <span class="meta">{s.count ? `${s.count}× · ` : ''}{fmtDate(s.last)}</span>
            <span class="muted" aria-hidden="true">›</span>
          </button>
        {/each}
      {/each}
      {#if sections.length === 0}
        <p class="muted center">No exercises match "{search.trim()}".</p>
      {/if}
    {/if}
  </div>
{/if}

<style>
  .center {
    text-align: center;
    margin-top: 30px;
  }
  .name {
    display: block;
  }
  .group {
    display: block;
    font-size: 0.75rem;
    font-weight: 400;
    color: var(--muted);
    margin-top: 1px;
  }
  .meta {
    font-size: 0.8rem;
    font-weight: 400;
    color: var(--muted);
    white-space: nowrap;
  }
</style>
