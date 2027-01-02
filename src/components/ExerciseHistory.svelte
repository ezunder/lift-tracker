<script lang="ts">
  import ScreenHeader from './ScreenHeader.svelte';
  import { onMount, untrack } from 'svelte';
  import { describeSets, fmtDateTime } from '../lib/format.ts';
  import { chartMetric, getSessions, wasDone, type Session } from '../lib/history.ts';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import { prefs } from '../lib/prefs.svelte.ts';
  import { prefill } from '../lib/workout.ts';
  import type { Exercise } from '../lib/types.ts';
  import EntryEditor from './EntryEditor.svelte';
  import HistoryChart from './HistoryChart.svelte';

  let { exercise, startAdding = false, onBack, onChanged }: { exercise: Exercise; /** Goes straight to adding a past entry. */ startAdding?: boolean; onBack: () => void; onChanged: () => void } = $props();

  let sessions = $state<Session[] | null>(null);
  let editing = $state<Session | 'new' | null>(null);
  const newestFirst = $derived(sessions ? [...sessions].reverse() : []);

  async function load() {
    sessions = await getSessions(exercise.id!);
  }

  onMount(async () => {
    await load();
    if (untrack(() => startAdding)) edit('new');
  });

  /** A new entry starts from the last one. */
  const startSets = $derived(prefill(exercise, sessions?.findLast(wasDone)).map(({ weight, reps }) => ({ weight, reps })));

  function edit(s: Session | 'new') {
    editing = s;
    window.scrollTo({ top: 0 });
    openLayer(() => (editing = null));
  }

  async function closeEditor(changed: boolean) {
    if (changed) {
      await load();
      onChanged();
    }
    goBack();
  }
</script>

{#if editing}
  <EntryEditor {exercise} session={editing === 'new' ? null : editing} {startSets} onClose={closeEditor} />
{:else}
  <div class="screen">
    <ScreenHeader title="" backLabel="History" {onBack} />
    <h1 class="heading">{exercise.name}</h1>

    {#if sessions}
      {#if sessions.length}
        <HistoryChart {sessions} metric={chartMetric(exercise, sessions)} colors={prefs.setColors} />
      {/if}
      <button class="btn btn-wide add" onclick={() => edit('new')}>+ Add past entry</button>
      <h2 class="sub">{sessions.length ? `${sessions.length} ${sessions.length === 1 ? 'entry' : 'entries'} · tap one to fix or delete it` : 'No entries yet'}</h2>
      {#each newestFirst as s (s.workoutId)}
        <button class="row" onclick={() => edit(s)}>
          <span class="grow">
            <span class="when">{fmtDateTime(s.at)}</span>
            <span class="sets">{wasDone(s) ? describeSets(s.sets, exercise.measure) : 'No sets recorded'}</span>
            {#if s.note}<span class="note"><span aria-hidden="true">◆</span> {s.note.text}</span>{/if}
          </span>
          <span class="muted" aria-hidden="true">›</span>
        </button>
      {/each}
    {/if}
  </div>
{/if}

<style>
  .add {
    margin-top: 14px;
    border-style: dashed;
    color: var(--blue);
    font-weight: 700;
  }
  .heading {
    font-size: 1.5rem;
    color: var(--green-text);
    margin: 4px 0 12px;
    text-align: center;
  }
  .sub {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--muted);
    margin: 20px 0 6px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    text-align: left;
    background: none;
    border: none;
    border-bottom: 1px solid var(--line-soft);
    padding: 10px 2px;
    color: inherit;
  }
  .row:active {
    background: var(--panel-2);
  }
  .grow {
    flex: 1;
    min-width: 0;
  }
  .when {
    display: block;
    font-size: 0.8rem;
    color: var(--cyan);
  }
  .sets {
    display: block;
  }
  .note {
    display: block;
    margin-top: 2px;
    font-size: 0.9rem;
    color: var(--note);
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
</style>
