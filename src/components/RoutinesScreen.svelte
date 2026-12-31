<script lang="ts">
  // Settings › Routines: make and edit routines, choose the ones on the home screen, and put them in order.
  import { onDestroy } from 'svelte';
  import { DragList } from '../lib/dragList.svelte.ts';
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

  /** The new order, shown while it's being saved. */
  let moved = $state<Routine[] | null>(null);
  const list = $derived(moved ?? routines);
  const drag = new DragList(async (from, to) => {
    const next = $state.snapshot(list) as Routine[];
    next.splice(to, 0, ...next.splice(from, 1));
    moved = next;
    await saveRoutineOrder(next);
    await onChanged();
    if (moved === next) moved = null;
  });
  onDestroy(() => drag.stop());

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
      <p class="muted intro">Tap a routine to edit it. Checked ones show on the home screen, and the rest are under <b>Other Routines</b>.{#if list.length > 1}{' '}Drag <svg class="inline" viewBox="0 0 20 14" role="img" aria-label="the handle"><path d="M1 2h18M1 7h18M1 12h18" /></svg> to change the order.{/if}</p>
      <p class="hint count">{shownCount} of {routines.length} on the home screen</p>
    {/if}

    <div class="routines" class:dragging={drag.from >= 0} data-drag-list>
    {#each list as r, i (r.id)}
      <div class="list-row" class:off={!isOnHome(r)} class:held={drag.from === i} class:settling={drag.isSettling} style:transform={drag.offset(i)}>
        <label class="check"><input type="checkbox" aria-label="Show {r.name} on the home screen" checked={isOnHome(r)} onchange={() => toggle(r)} /></label>
        <button class="open" aria-label="Edit {r.name}" onclick={() => open(r)}>
          <span class="name">{r.name}</span>
          <span class="sub">{summary(r)}</span>
        </button>
        {#if list.length > 1}
          <button
            class="handle"
            aria-label="Move {r.name}: drag, or use the up and down arrow keys"
            onpointerdown={(e) => drag.start(e, i)}
            onpointermove={(e) => drag.move(e)}
            onpointerup={(e) => drag.end(e)}
            onpointercancel={(e) => drag.cancel(e)}
            onkeydown={(e) => drag.key(e, i, list.length)}
            oncontextmenu={(e) => e.preventDefault()}
          >
            <svg viewBox="0 0 20 14" aria-hidden="true"><path d="M1 2h18M1 7h18M1 12h18" /></svg>
          </button>
        {/if}
      </div>
    {/each}
    </div>
    {#if !routines.length}
      <p class="muted" style="text-align:center;margin-top:30px">No routines yet. Tap "+ New routine" to make one.</p>
    {/if}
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
    padding: 0;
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
  .routines {
    position: relative; /* rows measure their place from here */
  }
  .dragging {
    user-select: none;
    -webkit-user-select: none;
  }
  .dragging .list-row {
    transition: transform 0.15s ease-out;
  }
  /* Keeps up with the finger, then slides into place when let go. */
  .dragging .held {
    position: relative;
    z-index: 1;
    border-color: var(--blue);
    background: var(--panel-2);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
  }
  .dragging .held:not(.settling) {
    transition: none;
  }
  .handle {
    align-self: stretch;
    flex: none;
    display: flex;
    align-items: center;
    padding: 0 16px 0 14px;
    background: none;
    border: none;
    cursor: grab;
    touch-action: none; /* drags the row instead of scrolling */
    -webkit-touch-callout: none;
  }
  .handle svg,
  .inline {
    width: 20px;
    fill: none;
    stroke: var(--muted);
    stroke-width: 2;
    stroke-linecap: round;
  }
  .inline {
    width: 14px;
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
