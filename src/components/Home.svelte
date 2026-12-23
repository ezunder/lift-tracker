<script lang="ts">
  import { isOnHome } from '../lib/edit.ts';
  import { fmtDate } from '../lib/format.ts';
  import type { Exercise, Routine } from '../lib/types.ts';
  import type { Draft } from '../lib/workout.ts';
  import BackupReminder from './BackupReminder.svelte';
  import UpdateNote from './UpdateNote.svelte';
  import ImportCard from './ImportCard.svelte';
  import RoutineList from './RoutineList.svelte';

  let {
    exercises,
    routines,
    draft,
    onStartRoutine,
    onOther,
    onSingle,
    onBrowse,
    onResume,
    onDiscard,
    onImported,
    onHistory,
    onSettings,
  }: {
    exercises: Exercise[];
    routines: Routine[];
    draft: Draft | null;
    onStartRoutine: (r: Routine) => void;
    onOther: () => void;
    onSingle: () => void;
    onBrowse: () => void;
    onResume: () => void;
    onDiscard: () => void;
    onImported: () => void;
    onHistory: () => void;
    onSettings: () => void;
  } = $props();

  const homeRoutines = $derived(routines.filter(isOnHome));
  const hasOthers = $derived(homeRoutines.length < routines.length);
</script>

<div class="screen">
  <header class="home-header">
    <h1>🏋️ LIFT TRACKER</h1>
    <nav class="corner" aria-label="More">
      <button onclick={onHistory}><span class="icon" aria-hidden="true">🕘</span>History</button>
      <button onclick={onSettings}><span class="icon" aria-hidden="true">⚙️</span>Settings</button>
    </nav>
  </header>

  {#if exercises.length === 0}
    <ImportCard {onImported} />
  {:else}
    {#if draft}
      <div class="resume">
        <div>
          <div class="resume-label">Workout in progress</div>
          <div class="resume-title">{draft.title}</div>
          <div class="muted small">
            Started {fmtDate(draft.startedAt)} · {draft.index} of {draft.queue.length} done
          </div>
        </div>
        <div class="resume-actions">
          <button class="btn btn-primary" onclick={onResume}>Resume</button>
          <button class="btn" onclick={onDiscard}>Discard</button>
        </div>
      </div>
    {/if}

    <UpdateNote />
    <BackupReminder />

    <p class="prompt">Select your workout:</p>
    <RoutineList routines={homeRoutines} disabled={!!draft} onStart={onStartRoutine} />

    {#if hasOthers}
      <div class="other-row">
        <button class="other-btn" onclick={onOther} disabled={!!draft}>Other Routines <span aria-hidden="true">›</span></button>
      </div>
    {:else if routines.length === 0}
      <p class="muted center">No routines yet. Make one in Settings, under Routines.</p>
    {/if}

    <div class="other-row">
      <button class="btn btn-wide single" onclick={onSingle} disabled={!!draft}>📋 Single exercise</button>
    </div>
    <div class="other-row">
      <button class="btn btn-wide single" onclick={onBrowse}>💪 Browse exercises</button>
    </div>
    {#if draft}
      <p class="muted small center">Finish or discard the workout in progress to start another.</p>
    {/if}
  {/if}
</div>

<style>
  .home-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin: 4px 0 18px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
  }
  h1 {
    font-size: 1.35rem;
    font-weight: 800;
    letter-spacing: 1px;
    margin: 0;
    white-space: nowrap;
  }
  .corner {
    display: flex;
    gap: 2px;
  }
  .corner button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    min-width: 54px;
    padding: 4px 4px 2px;
    background: none;
    border: none;
    border-radius: 10px;
    color: var(--muted);
    font-size: 0.68rem;
    font-weight: 600;
  }
  .corner button:active {
    background: var(--panel-2);
  }
  .corner .icon {
    font-size: 1.3rem;
  }
  /* Lines up with the routine buttons, which leave room on the left for the date. */
  .other-row {
    padding-left: 60px;
    margin-bottom: 12px;
  }
  .other-btn {
    width: 100%;
    background: var(--panel);
    color: var(--blue);
    border: 2px solid var(--blue);
    border-radius: 12px;
    padding: 14px 12px;
    font-size: 1.15rem;
    font-weight: 700;
  }
  .prompt {
    font-size: 22px;
    font-weight: 600;
    color: var(--text-2);
    margin: 20px 0 20px;
  }
  .single {
    padding: 14px 12px;
    font-size: 1.15rem;
  }
  /* In the light theme the usual faint border disappears; use the Other Routines border. */
  :global(:root[data-theme='light']) .single {
    border: 2px solid var(--blue);
  }
  .resume {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    background: var(--info-bg);
    border: 1px solid var(--info-line);
    border-radius: 12px;
    padding: 12px 14px;
    margin-bottom: 16px;
  }
  .resume-label {
    font-size: 0.75rem;
    color: var(--cyan);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .resume-title {
    font-weight: 700;
    font-size: 1.1rem;
  }
  .resume-actions {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .small {
    font-size: 0.8rem;
  }
  .center {
    text-align: center;
  }
</style>
