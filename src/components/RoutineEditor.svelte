<script lang="ts">
  import ScreenHeader from './ScreenHeader.svelte';
  import { ask, askDiscard } from '../lib/dialog.svelte.ts';
  import { onMount as onMountGuard } from 'svelte';
  import { goBack, openLayer, setLeaveGuard } from '../lib/nav.svelte.ts';
  import { untrack } from 'svelte';
  import { deleteRoutine, saveRoutine } from '../lib/edit.ts';
  import type { Exercise, Routine } from '../lib/types.ts';
  import { DragList } from '../lib/dragList.svelte.ts';
  import DragHandle from './DragHandle.svelte';
  import ExerciseSelect from './ExerciseSelect.svelte';
  import RoutineTemplatePicker from './RoutineTemplatePicker.svelte';

  let {
    routine,
    exercises,
    otherNames,
    onClose,
    templates,
    backLabel = 'Routines',
  }: {
    routine: Routine | null;
    exercises: Exercise[];
    otherNames: string[];
    onClose: (changed: boolean) => void;
    /** Routines a new routine can start from. */
    templates: Routine[];
    backLabel?: string;
  } = $props();

  // The editor works on a copy taken when it opens.
  const startName = untrack(() => routine?.name ?? '');
  const startIds = untrack(() => [...(routine?.exerciseIds ?? [])]);

  let name = $state(startName);
  let ids = $state<number[]>([...startIds]);
  let error = $state('');
  let busy = $state(false);

  const exById = $derived(new Map(exercises.map((e) => [e.id!, e])));
  const dirty = $derived(name !== startName || JSON.stringify(ids) !== JSON.stringify(startIds));

  const drag = new DragList((from, to) => ids.splice(to, 0, ...ids.splice(from, 1)));

  async function save() {
    error = '';
    const n = name.trim();
    if (!n) return (error = 'Enter a name.');
    if (otherNames.some((o) => o.toLowerCase() === n.toLowerCase())) return (error = 'Another routine already has that name.');
    busy = true;
    try {
      await saveRoutine({
        // Keep everything else about an existing routine, such as whether it's on the start screen.
        ...(routine?.id != null ? ($state.snapshot(routine) as Routine) : { position: 0, importedLastDone: null, onHome: true }),
        name: n,
        exerciseIds: $state.snapshot(ids),
      });
      onClose(true);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
      busy = false;
    }
  }

  onMountGuard(() => setLeaveGuard(() => !dirty || askDiscard()));

  async function cancel() {
    if (dirty && !(await askDiscard())) return;
    onClose(false);
  }

  /** For a new routine: the routine it was started from, if any. */
  let template = $state<Routine | null>(null);
  let picking = $state(false);
  /** The name filled in from the template, so picking another template can replace it. */
  let autoName = '';

  function openPicker() {
    picking = true;
    openLayer(() => (picking = false));
  }

  async function pick(r: Routine) {
    await goBack();
    useTemplate(r);
  }

  function useTemplate(t: Routine | null) {
    template = t;
    ids = t ? t.exerciseIds.filter((id) => exById.has(id)) : [];
    if (!name.trim() || name === autoName) {
      const taken = new Set(otherNames.map((n) => n.toLowerCase()));
      let n = t ? `${t.name} (copy)` : '';
      for (let i = 2; t && taken.has(n.toLowerCase()); i++) n = `${t.name} (copy ${i})`;
      name = autoName = n;
    }
  }

  async function remove() {
    if (!routine?.id) return;
    if (!(await ask({ title: `Delete ${routine.name}?`, message: 'Past workouts from it stay in History.', ok: 'Delete', danger: true }))) return;
    await deleteRoutine(routine.id);
    onClose(true);
  }
</script>

<div class="screen">
  <ScreenHeader title={routine ? 'EDIT ROUTINE' : 'NEW ROUTINE'} {backLabel} onBack={cancel} />

  {#if !routine && templates.length}
    {#if template}
      <div class="from">
        <span class="grow">Copied from <b>{template.name}</b></span>
        <button class="link" onclick={openPicker}>Change</button>
        <button class="link" onclick={() => useTemplate(null)}>Clear</button>
      </div>
    {:else}
      <button class="btn btn-wide start-from" onclick={openPicker}>
        <span class="grow">
          <span class="sf-title">Start from another routine</span>
          <span class="sf-sub">Copy its exercises, then change what you like</span>
        </span>
        <span aria-hidden="true">›</span>
      </button>
    {/if}
  {/if}

  <label class="field">
    <span>Name</span>
    <input class="input" bind:value={name} autocomplete="off" />
  </label>

  <div class="field">
    <span>Exercises, in order</span>
    <div class:dragging={drag.from >= 0} data-drag-list>
    {#each ids as id, i (i)}
      {@const ex = exById.get(id)}
      <div class="list-row" class:held={drag.from === i} class:settling={drag.isSettling} style:transform={drag.offset(i)}>
        <span class="num">{i + 1}</span>
        <span class="grow">
          {ex?.name ?? 'Deleted exercise'}
          {#if ex?.hidden}<span class="badge">hidden</span>{/if}
        </span>
        <button class="btn small" aria-label="Remove {ex?.name ?? 'exercise'}" onclick={() => ids.splice(i, 1)}>✕</button>
        {#if ids.length > 1}<DragHandle {drag} index={i} count={ids.length} name={ex?.name ?? 'exercise'} />{/if}
      </div>
    {/each}
    </div>
    {#if !ids.length}<p class="muted">No exercises yet. Add some below.</p>{/if}
  </div>

  <ExerciseSelect {exercises} onAdd={(id) => ids.push(id)} />
  {#if ids.some((id) => exById.get(id)?.hidden)}
    <p class="hint">Hidden exercises are skipped when you start this routine.</p>
  {/if}

  {#if error}<p class="error" role="alert">{error}</p>{/if}

  <div class="actions">
    <button class="btn" onclick={cancel}>Cancel</button>
    <button class="btn btn-primary" onclick={save} disabled={busy}>Save</button>
  </div>

  {#if routine}
    <div class="danger-zone">
      <button class="btn btn-wide btn-danger" onclick={remove}>Delete routine</button>
    </div>
  {/if}
</div>

{#if picking}
  <RoutineTemplatePicker routines={templates} {exercises} onPick={pick} />
{/if}

<style>
  .start-from {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
    padding: 12px 14px;
    text-align: left;
    border: 1px dashed var(--blue);
    color: var(--blue);
    font-size: 1.2rem;
  }
  .sf-title,
  .sf-sub {
    display: block;
  }
  .sf-title {
    font-size: 1rem;
    font-weight: 700;
  }
  .sf-sub {
    font-size: 0.78rem;
    font-weight: 400;
    color: var(--muted);
    margin-top: 2px;
  }
  .from {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 16px;
    padding: 10px 14px;
    border-radius: 10px;
    background: var(--info-bg);
    border: 1px solid var(--info-line);
    font-size: 0.9rem;
  }
  .link {
    background: none;
    border: none;
    padding: 2px 0;
    color: var(--blue);
    font-weight: 700;
  }
  .num {
    color: var(--cyan);
    font-weight: 800;
    min-width: 18px;
  }
  /* The handle reaches the edge of the row. */
  .list-row:has(:global([data-drag-handle])) {
    padding-right: 0;
  }
  .btn.small {
    padding: 6px 10px;
    min-width: 36px;
  }
</style>
