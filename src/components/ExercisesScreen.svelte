<script lang="ts">
  // Browse Exercises, and the editor that opens over it.
  import type { Exercise } from '../lib/types.ts';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import ExerciseBrowser from './ExerciseBrowser.svelte';
  import ExerciseEditor from './ExerciseEditor.svelte';

  let {
    exercises,
    busy,
    onStart,
    onChanged,
  }: {
    exercises: Exercise[];
    /** A workout is in progress, so another can't be started. */
    busy: boolean;
    onStart: (ex: Exercise) => void;
    onChanged: () => Promise<void>;
  } = $props();

  let editing = $state<Exercise | 'new' | null>(null);
  let browser = $state<ReturnType<typeof ExerciseBrowser>>();
  let chosen = $state<number>();

  const editingId = $derived(editing && editing !== 'new' ? editing.id : null);
  const allGroups = $derived([...new Set(exercises.map((e) => e.muscleGroup).filter(Boolean))].sort());

  function open(item: Exercise | 'new') {
    if (item !== 'new') chosen = item.id;
    editing = item;
    window.scrollTo({ top: 0 });
    openLayer(() => {
      editing = null;
      window.scrollTo({ top: 0 });
    });
  }

  async function closeEditor(changed: boolean) {
    let added: number | undefined;
    if (changed) {
      const before = new Set(exercises.map((e) => e.id));
      await onChanged();
      // Show an exercise that was just added.
      if (editing === 'new') added = exercises.find((e) => !before.has(e.id))?.id;
    }
    await goBack();
    if (changed) browser?.edited(added);
  }
</script>

{#if editing}
  <ExerciseEditor
    exercise={editing === 'new' ? null : editing}
    groups={allGroups}
    otherNames={exercises.filter((e) => e.id !== editingId).map((e) => e.name)}
    onClose={closeEditor}
  />
{/if}
<!-- Stays open behind the editor, so it's just as it was afterwards. -->
<div class:away={editing}>
  <ExerciseBrowser bind:this={browser} {exercises} {busy} {onStart} bind:chosen onEdit={open} onNew={() => open('new')} />
</div>

<style>
  .away {
    display: none;
  }
</style>
