<script lang="ts">
  import type { Exercise } from '../lib/types.ts';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import ExerciseBrowser from './ExerciseBrowser.svelte';
  import ExerciseEditor from './ExerciseEditor.svelte';

  let { exercises, onChanged }: { exercises: Exercise[]; onChanged: () => Promise<void> } = $props();

  let editing = $state<Exercise | 'new' | null>(null);
  // Kept here so the list is as it was after closing the editor.
  let search = $state('');
  let chosen = $state<number>();
  let showHidden = $state(false);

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
    if (changed) {
      const before = new Set(exercises.map((e) => e.id));
      await onChanged();
      // Show an exercise that was just added.
      const added = editing === 'new' ? exercises.find((e) => !before.has(e.id)) : undefined;
      if (added) {
        chosen = added.id;
        search = '';
      }
    }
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
  <ExerciseBrowser {exercises} sortKey="exercisesSort" bind:search bind:chosen bind:showHidden onEdit={open} onNew={() => open('new')} />
{/if}
