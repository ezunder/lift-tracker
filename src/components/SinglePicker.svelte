<script lang="ts">
  import { onMount } from 'svelte';
  import { fmtDate } from '../lib/format.ts';
  import { lastDoneByExercise } from '../lib/history.ts';
  import { organize } from '../lib/organize.ts';
  import { prefs, saveSort } from '../lib/prefs.svelte.ts';
  import type { Exercise } from '../lib/types.ts';
  import ScreenHeader from './ScreenHeader.svelte';
  import SortControls from './SortControls.svelte';

  let { exercises, onPick }: { exercises: Exercise[]; onPick: (ex: Exercise) => void } = $props();

  let search = $state('');
  let last = $state(new Map<number, number>());

  onMount(async () => {
    last = await lastDoneByExercise();
  });

  const sections = $derived(organize(exercises.filter((ex) => !ex.hidden), prefs.singleSort, search, last));
  const flat = $derived(prefs.singleSort !== 'group');
</script>

<div class="screen">
  <ScreenHeader title="SINGLE EXERCISE" />
  <SortControls bind:search sort={prefs.singleSort} onSort={(s) => saveSort('singleSort', s)} />

  {#each sections as sec (sec.name)}
    {#if sec.name}<h2 class="group">{sec.name}</h2>{/if}
    <div class="grid">
      {#each sec.list as ex (ex.id)}
        {@const t = last.get(ex.id!)}
        <button class="ex" onclick={() => onPick(ex)}>
          <span class="name">{ex.name}</span>
          {#if flat}
            <span class="sub">{prefs.singleSort === 'recent' ? `${ex.muscleGroup} · ${t ? fmtDate(t) : 'not yet'}` : ex.muscleGroup}</span>
          {/if}
        </button>
      {/each}
    </div>
  {:else}
    <p class="muted center">No exercises match "{search.trim()}".</p>
  {/each}
</div>

<style>
  .group {
    color: var(--cyan);
    font-size: 1rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 1px;
    margin: 18px 0 8px;
    padding-left: 8px;
    border-left: 3px solid var(--cyan);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .ex {
    background: var(--panel);
    border: 1px solid var(--line-2);
    border-radius: 10px;
    padding: 12px 10px;
    font-weight: 700;
    font-size: 1rem;
  }
  .ex:active {
    background: var(--panel-2);
  }
  .name,
  .sub {
    display: block;
  }
  .sub {
    font-size: 0.72rem;
    font-weight: 400;
    color: var(--muted);
    margin-top: 3px;
  }
  .center {
    text-align: center;
    margin-top: 30px;
  }
</style>
