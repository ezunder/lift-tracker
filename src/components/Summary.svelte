<script lang="ts">
  import { onMount } from 'svelte';
  import { randomVictory } from '../lib/pictures.ts';
  import { describeSets } from '../lib/format.ts';
  import { compareSets, wasDone } from '../lib/history.ts';
  import type { LogEntry } from '../lib/workout.ts';

  let {
    title,
    log,
    complete,
    routine,
    onDone,
  }: { title: string; log: LogEntry[]; complete: boolean; /** Not just a single exercise. */ routine: boolean; onDone: () => void } = $props();

  const records = $derived(log.filter((e) => e.record).length);

  let victoryUrl = $state<string | null>(null);

  onMount(() => {
    // An end-of-workout picture is for finishing a whole routine.
    if (!complete || !routine) return;
    let url: string | null = null;
    randomVictory().then((blob) => {
      if (blob) victoryUrl = url = URL.createObjectURL(blob);
    });
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  });


  const count = $derived(`${log.length} ${log.length === 1 ? 'exercise' : 'exercises'} done`);
  const subtitle = $derived(complete ? title : title ? `${title} · ended early, ${count}` : `Ended early, ${count}`);
</script>

<div class="screen">
  <h1 class="done">{complete ? 'Workout complete!' : 'Workout saved'}</h1>
  {#if subtitle}<p class="muted center">{subtitle}</p>{/if}
  {#if records}
    <p class="records">🏆 {records === 1 ? 'A new personal best!' : `${records} new personal bests!`}</p>
  {/if}
  {#if victoryUrl}<img class="victory" src={victoryUrl} alt="" />{/if}
  <div class="stats">
    {#each log as entry, i (i)}
      {@const change = entry.before && compareSets(entry.measure, entry.sets, entry.before)}
      <div class="line">
        <b>{entry.name}</b>: {wasDone(entry) ? describeSets(entry.sets, entry.measure) : 'no sets recorded'}
        {#if change}<span class="change" class:better={change.better}>{change.better ? '▲ ' : ''}{change.text}</span>{/if}
        {#if entry.record}<span class="pr">🏆 New best: {entry.record}</span>{/if}
      </div>
    {/each}
  </div>
  <button class="btn btn-primary btn-wide finish" onclick={onDone}>Back to start</button>
</div>

<style>
  .change {
    display: block;
    color: var(--muted);
    font-size: 0.85rem;
    line-height: 1.4;
  }
  .change.better {
    color: var(--green-text);
    font-weight: 600;
  }
  .done {
    text-align: center;
    color: var(--green-text);
    font-size: 1.9rem;
    margin: 28px 0 4px;
  }
  .center {
    text-align: center;
    margin-top: 0;
  }
  .victory {
    display: block;
    width: 100%;
    max-height: 46vh;
    object-fit: contain;
    border-radius: 14px;
    margin: 16px 0 0;
  }
  .stats {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 16px 18px;
    margin: 20px 0;
    line-height: 1.7;
  }
  .finish {
    padding: 14px;
    font-size: 1.1rem;
    margin-top: 4px;
  }
  .records {
    text-align: center;
    color: var(--gold);
    font-weight: 800;
    font-size: 1.1rem;
    margin: 6px 0 0;
  }
  .pr {
    display: block;
    color: var(--gold);
    font-size: 0.85rem;
    font-weight: 700;
    margin-top: 2px;
  }
</style>
