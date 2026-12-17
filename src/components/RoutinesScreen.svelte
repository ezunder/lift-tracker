<script lang="ts">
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
  const exById =$derived(new Map(exercises.map((e) => [e.id!, e])));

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

    {#each routines as r (r.id)}
        <button class="list-row" onclick={() => open(r)}>
          <span class="grow">
            <span class="name">{r.name}</span>
            <span class="sub">{summary(r)}</span>
          </span>
          <span class="muted" aria-hidden="true">›</span>
        </button>
    {:else}
      <p class="muted" style="text-align:center;margin-top:30px">No routines yet. Tap "+ New routine" to make one.</p>
    {/each}
  </div>
{/if}

<style>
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
