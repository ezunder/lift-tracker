<script lang="ts">
  import { isOnHome } from '../lib/edit.ts';
  import { fmtDate } from '../lib/format.ts';
  import type { Exercise, Routine } from '../lib/types.ts';
  import type { Draft } from '../lib/workout.ts';
  import BackupReminder from './BackupReminder.svelte';
  import UpdateNote from './UpdateNote.svelte';
  import { install } from '../lib/install.svelte.ts';
  import ImportCard from './ImportCard.svelte';
  import InstallCard from './InstallCard.svelte';
  import RoutineList from './RoutineList.svelte';

  let {
    exercises,
    routines,
    draft,
    onStartRoutine,
    onOther,
    onBrowse,
    onNewRoutine,
    onBrowseRoutines,
    onResume,
    onDiscard,
    onImported,
    onFaq,
    onHistory,
    onSettings,
  }: {
    exercises: Exercise[];
    routines: Routine[];
    draft: Draft | null;
    onStartRoutine: (r: Routine) => void;
    onOther: () => void;
    onBrowse: () => void;
    /** Straight to making the first routine. */
    onNewRoutine: () => void;
    onBrowseRoutines: () => void;
    onResume: () => void;
    onDiscard: () => void;
    onImported: () => void;
    onFaq: () => void;
    onHistory: () => void;
    onSettings: () => void;
  } = $props();

  /** Only for a new user: anyone with exercises here already uses it in the browser. */
  const askInstall = $derived(exercises.length === 0 && install.ask);
  /** The routine, the one exercise, or how many exercises there are. */
  const resumeTitle = $derived.by(() => {
    if (!draft) return '';
    if (draft.routineId !== null) return draft.title;
    const { queue } = draft;
    return queue.length === 1 ? (exercises.find((ex) => ex.id === queue[0])?.name ?? draft.title) : `${queue.length} exercises`;
  });
  const homeRoutines = $derived(routines.filter(isOnHome));
  const hasOthers = $derived(homeRoutines.length < routines.length);

  // ---------- The size of the heading ----------

  let headerEl = $state<HTMLElement>();
  /** Fills the room beside the icons. Measured, because each kind of phone has its own font, some wider than others. */
  function fitHeading(header: HTMLElement) {
    const h1 = header.querySelector('h1')!;
    h1.style.fontSize = '10px'; // small, so it doesn't push the icons while they're measured
    const icons = header.querySelectorAll('.icon svg');
    const left = h1.getBoundingClientRect().left;
    // The same space before the first icon as there is after the last one.
    const space = header.getBoundingClientRect().right - icons[icons.length - 1].getBoundingClientRect().right;
    const room = icons[0].getBoundingClientRect().left - space - left;
    const size = (10 * room) / h1.getBoundingClientRect().width;
    h1.style.fontSize = `${Math.floor(Math.min(size, 32) * 10) / 10}px`;
  }
  $effect(() => {
    const header = headerEl;
    if (!header || askInstall) return;
    const watch = new ResizeObserver(() => fitHeading(header));
    fitHeading(header);
    watch.observe(header);
    return () => {
      watch.disconnect();
      header.querySelector('h1')!.style.fontSize = '';
    };
  });
</script>

{#snippet choice(icon: string, title: string, text: string, onclick: () => void, main = false)}
  <button class="choice" class:main {onclick}>
    <span class="choice-icon" aria-hidden="true">{icon}</span>
    <span class="choice-text"><b>{title}</b> <span>{text}</span></span>
    <span class="choice-arrow" aria-hidden="true">›</span>
  </button>
{/snippet}

<div class="screen">
  <header class="home-header" bind:this={headerEl}>
    <h1>🏋️ LIFT TRACKER</h1>
    <nav class="corner" aria-label="More">
      <button onclick={onFaq}>
        <span class="icon" aria-hidden="true">
          <!-- These are drawn, because emoji look different and sit at different heights on each kind of phone. -->
          <svg viewBox="0 0 24 24">
            <rect x="2" y="2" width="20" height="20" rx="5" fill="#b9bdc7" stroke="#7f8491" stroke-width="2" />
            <path d="M9.2 9.6a2.8 2.8 0 1 1 4.4 2.3c-1 .7-1.6 1.2-1.6 2.3" fill="none" stroke="#343842" stroke-width="2" stroke-linecap="round" />
            <circle cx="12" cy="17.3" r="1.25" fill="#343842" />
          </svg>
        </span>Help
      </button>
      {#if !askInstall}
        <button onclick={onHistory}>
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <rect x="2" y="2" width="20" height="20" rx="5" fill="#b9bdc7" stroke="#7f8491" stroke-width="2" />
              <path d="M6 17 10 12.2 14 14 18 7" fill="none" stroke="#0b57d0" stroke-width="1.8" stroke-linejoin="round" />
              <g fill="#0b57d0"><circle cx="6" cy="17" r="1.9" /><circle cx="10" cy="12.2" r="1.9" /><circle cx="14" cy="14" r="1.9" /><circle cx="18" cy="7" r="1.9" /></g>
            </svg>
          </span>History
        </button>
        <button onclick={onSettings}>
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <rect x="2" y="2" width="20" height="20" rx="5" fill="#b9bdc7" stroke="#7f8491" stroke-width="2" />
              <g fill="none" stroke="#343842"><circle cx="12" cy="12" r="3.6" stroke-width="2.4" /><path d="M16.4 12L18.6 12M15.1 15.1L16.7 16.7M12 16.4L12 18.6M8.9 15.1L7.3 16.7M7.6 12L5.4 12M8.9 8.9L7.3 7.3M12 7.6L12 5.4M15.1 8.9L16.7 7.3" stroke-width="2.3" /></g>
            </svg>
          </span>Settings
        </button>
      {/if}
    </nav>
  </header>

  {#if askInstall}
    <InstallCard />
  {:else if exercises.length === 0}
    <ImportCard {onImported} />
  {:else}
    {#if draft}
      <div class="resume">
        <div>
          <div class="resume-label">Workout in progress</div>
          <div class="resume-title">{resumeTitle}</div>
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

    {#if routines.length === 0}
      {@render choice('💪', 'Browse Exercises', 'See how to do each one, or start one now', onBrowse, true)}
      {@render choice('📋', 'Make a routine', 'Group exercises into a workout', onNewRoutine)}
      <p class="muted center later">Your routines will show here.</p>
    {:else}
      <!-- Above the routines, so it's in view however many there are. -->
      <div class="browse">
        <button class="btn btn-green" onclick={onBrowse}><span class="browse-icon" aria-hidden="true">💪</span><span>Browse<br />Exercises</span></button>
        <button class="btn btn-purple" onclick={onBrowseRoutines}><span class="browse-icon" aria-hidden="true">📋</span><span>Browse<br />Routines</span></button>
      </div>

      <p class="prompt">Start a Workout Routine:</p>
      <RoutineList routines={homeRoutines} disabled={!!draft} onStart={onStartRoutine} />

      {#if hasOthers}
        <div class="other-row">
          <button class="other-btn" onclick={onOther} disabled={!!draft}>Other Routines <span aria-hidden="true">›</span></button>
        </div>
      {/if}
    {/if}

    {#if draft}
      <p class="muted small center">Finish or discard the workout in progress to start another.</p>
    {/if}
  {/if}
</div>

<style>
  /* Stays at the top while the routines scroll. It also covers the gap above it, beside the phone's status bar. */
  .home-header {
    position: sticky;
    top: 0;
    z-index: 5;
    background: var(--bg);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    margin: calc(-12px - env(safe-area-inset-top)) -14px 18px;
    padding: calc(16px + env(safe-area-inset-top)) 14px 10px;
    border-bottom: 1px solid var(--line);
  }
  h1 {
    /* To start with. See fitHeading. */
    font-size: clamp(0.85rem, 11.1vw - 20.5px, 1.6rem);
    font-weight: 800;
    letter-spacing: 0.025em;
    margin: 0;
    white-space: nowrap;
  }
  .corner {
    display: flex;
    margin: 0 -12px 0 -6px; /* a little into the space at the side, to leave room for the heading */
  }
  .corner button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    width: 52px; /* evenly spaced icons */
    padding: 4px 0 2px;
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
    display: flex;
    align-items: center;
    justify-content: center;
    height: 30px;
  }
  .corner svg {
    display: block;
    width: 24px;
    height: 24px;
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
  .browse {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin: 14px 0 12px;
  }
  .browse .btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: clamp(6px, 3vw, 14px);
    padding: 12px 4px;
    font-size: clamp(1.1rem, 5.4vw, 1.4rem);
    line-height: 1.2;
    text-align: left;
  }
  .browse-icon {
    font-size: 1.35em;
  }
  .choice {
    display: flex;
    align-items: center;
    gap: 16px;
    width: 100%;
    margin-top: 14px;
    padding: 20px 18px;
    background: var(--panel);
    border: 1px solid var(--line-2);
    border-radius: 14px;
    text-align: left;
  }
  .choice.main {
    background: var(--green);
    border-color: var(--green);
    color: #fff;
  }
  .choice-icon {
    font-size: 2rem;
  }
  .choice-text {
    flex: 1;
    line-height: 1.35;
  }
  .choice-text b {
    display: block;
    margin-bottom: 3px;
    font-size: 1.2rem;
  }
  .choice-arrow {
    font-size: 1.4rem;
  }
  .later {
    margin-top: 22px;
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
