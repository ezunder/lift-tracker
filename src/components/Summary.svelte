<script lang="ts">
  import { tell } from '../lib/dialog.svelte.ts';
  import { onMount } from 'svelte';
  import { saveBackupCopy } from '../lib/backup.ts';
  import { randomVictory } from '../lib/pictures.ts';
  import { describeSets } from '../lib/format.ts';
  import type { LogEntry } from '../lib/workout.ts';

  let { title, log, complete, onDone }: { title: string; log: LogEntry[]; complete: boolean; onDone: () => void } = $props();

  const records = $derived(log.filter((e) => e.record).length);

  let saving = $state(false);
  let saved = $state(false);
  let victoryUrl = $state<string | null>(null);

  onMount(() => {
    let url: string | null = null;
    randomVictory().then((blob) => {
      if (blob) victoryUrl = url = URL.createObjectURL(blob);
    });
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  });

  async function save() {
    saving = true;
    try {
      saved = await saveBackupCopy();
    } catch (err) {
      tell("Couldn't save the backup", String(err instanceof Error ? err.message : err));
    } finally {
      saving = false;
    }
  }
</script>

<div class="screen">
  <h1 class="done">{complete ? 'Workout complete!' : 'Workout saved'}</h1>
  <p class="muted center">{title}{complete ? '' : ` · ended early, ${log.length} ${log.length === 1 ? 'exercise' : 'exercises'} done`}</p>
  {#if records}
    <p class="records">🏆 {records === 1 ? 'A new personal best!' : `${records} new personal bests!`}</p>
  {/if}
  {#if victoryUrl && complete}<img class="victory" src={victoryUrl} alt="Victory" />{/if}
  <div class="stats">
    {#each log as entry, i (i)}
      <div class="line">
        <b>{entry.name}</b>: {describeSets(entry.sets, entry.measure)}
        {#if entry.record}<span class="pr">🏆 New best: {entry.record}</span>{/if}
      </div>
    {/each}
  </div>
  <button class="btn btn-wide save" onclick={save} disabled={saving || saved}>
    {saved ? 'Backup file saved ✓' : saving ? 'Saving…' : 'Save a backup file'}
  </button>
  <p class="hint">Keeps a copy outside the app, in Files, iCloud or Google Drive.</p>
  <button class="btn btn-primary btn-wide back" onclick={onDone}>Back to start</button>
</div>

<style>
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
  .back {
    padding: 14px;
    font-size: 1.1rem;
    margin-top: 14px;
  }
  .save {
    padding: 12px;
  }
  .hint {
    text-align: center;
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
