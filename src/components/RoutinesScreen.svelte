<script lang="ts">
  // Settings › Routines: make and edit routines, choose the ones on the home screen, and put them in order.
  import { isOnHome, saveRoutineOrder, setOnHome } from '../lib/edit.ts';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import type { Exercise, Routine } from '../lib/types.ts';
  import RoutineEditor from './RoutineEditor.svelte';
  import ScreenHeader from './ScreenHeader.svelte';

  let {
    routines,
    exercises,
    onChanged,
  }: { routines: Routine[]; exercises: Exercise[]; onChanged: () => Promise<void> } = $props();

  let editing = $state<Routine | 'new' | null>(null);

  const editingId = $derived(editing && editing !== 'new' ? editing.id : null);
  const exById = $derived(new Map(exercises.map((e) => [e.id!, e])));

  function open(item: Routine | 'new') {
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

  const shownCount = $derived(routines.filter(isOnHome).length);

  async function toggle(r: Routine) {
    await setOnHome(r.id!, !isOnHome(r));
    await onChanged();
  }

  async function move(i: number, delta: number) {
    const j = i + delta;
    if (j < 0 || j >= routines.length) return;
    const list = $state.snapshot(routines) as Routine[];
    [list[i], list[j]] = [list[j], list[i]];
    await saveRoutineOrder(list);
    await onChanged();
  }

  function summary(r: Routine): string {
    const names = r.exerciseIds.map((id) => exById.get(id)?.name).filter(Boolean);
    return names.length ? names.join(', ') : 'No exercises yet';
  }
</script>

{#if editing}
  <RoutineEditor
    routine={editing === 'new' ? null : editing}
    {exercises}
    otherNames={routines.filter((r) => r.id !== editingId).map((r) => r.name)}
    onClose={closeEditor}
    templates={routines}
  />
{:else}
  <div class="screen with-tabs">
    <ScreenHeader title="ROUTINES" />
    <div class="toolbar">
      <button class="btn btn-primary" style="flex:1" onclick={() => open('new')}>+ New routine</button>
    </div>

    {#if routines.length}
      <p class="muted intro">Tap a routine to edit it. Checked ones show on the home screen, and the rest are under <b>Other Routines</b>.</p>
      <p class="hint count">{shownCount} of {routines.length} on the home screen</p>
    {/if}

    {#each routines as r, i (r.id)}
      <div class="list-row" class:off={!isOnHome(r)}>
        <label class="check"><input type="checkbox" aria-label="Show {r.name} on the home screen" checked={isOnHome(r)} onchange={() => toggle(r)} /></label>
        <button class="open" aria-label="Edit {r.name}" onclick={() => open(r)}>
          <span class="name">{r.name}</span>
          <span class="sub">{summary(r)}</span>
        </button>
        <button class="btn small" aria-label="Move {r.name} up" onclick={() => move(i, -1)} disabled={i === 0}>↑</button>
        <button class="btn small" aria-label="Move {r.name} down" onclick={() => move(i, 1)} disabled={i === routines.length - 1}>↓</button>
      </div>
    {:else}
      <p class="muted" style="text-align:center;margin-top:30px">No routines yet. Tap "+ New routine" to make one.</p>
    {/each}
  </div>
{/if}

<style>
  .intro {
    font-size: 0.9rem;
    margin: 0 0 4px;
  }
  .count {
    margin: 0 0 12px;
  }
  div.list-row {
    gap: 6px;
    padding: 0 8px 0 0;
  }
  div.list-row:active {
    background: var(--panel);
  }
  /* Its whole corner of the row responds to a tap, so it isn't mixed up with editing. */
  .check {
    align-self: stretch;
    display: flex;
    align-items: center;
    padding: 0 10px 0 14px;
    cursor: pointer;
  }
  .check input {
    width: 22px;
    height: 22px;
    margin: 0;
    accent-color: var(--blue);
  }
  .open {
    flex: 1;
    min-width: 0;
    padding: 12px 0;
    background: none;
    border: none;
    font: inherit;
    text-align: left;
  }
  .open:active .name {
    color: var(--blue);
  }
  .off .name {
    color: var(--muted);
  }
  .btn.small {
    padding: 8px 12px;
  }
  .name {
    display: block;
  }
  .sub {
    display: block;
    font-size: 0.8rem;
    font-weight: 400;
    color: var(--muted);
    margin-top: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
