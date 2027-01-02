<script lang="ts">
  import { isOnHome } from '../lib/edit.ts';
  import { fmtDate } from '../lib/format.ts';
  import type { Exercise, Routine } from '../lib/types.ts';
  import type { Draft } from '../lib/workout.ts';
  import BackupReminder from './BackupReminder.svelte';
  import UpdateNote from './UpdateNote.svelte';
  import { install } from '../lib/install.svelte.ts';
  import { forgetCode, hasEverything, setup } from '../lib/setup.svelte.ts';
  import FriendSetup from './FriendSetup.svelte';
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

  /** The friend's exercises are downloading, or added and waiting for "Continue". */
  let friendStarted = $state(false);
  /** Anyone with exercises here already uses it in the browser, unless they're from an app that was installed before. */
  const askInstall = $derived(install.ask && (exercises.length === 0 || install.before));
  // Opening a friend's link again, to install the app a second time: there's nothing left to download.
  $effect(() => {
    if (!setup.code || askInstall || exercises.length === 0 || !hasEverything()) return;
    forgetCode();
    setup.code = null;
  });
  /** The routine, the one exercise, or how many exercises there are. */
  const resumeTitle = $derived.by(() => {
    if (!draft) return '';
    if (draft.routineId !== null) return draft.title;
    const { queue } = draft;
    return queue.length === 1 ? (exercises.find((ex) => ex.id === queue[0])?.name ?? draft.title) : `${queue.length} exercises`;
  });
  const homeRoutines = $derived(routines.filter(isOnHome));
  const hasOthers = $derived(homeRoutines.length < routines.length);

  /** Moves the name to the middle of the weightlifter, which each kind of phone draws at a different height. */
  function centerOnLifter(name: SVGElement) {
    const el = name.parentElement!.querySelector('.lifter')!;
    const text = el.textContent!;
    const { fontWeight, fontFamily, fontSize } = getComputedStyle(el);
    const canvas = document.createElement('canvas');
    const width = (canvas.width = canvas.height = 200);
    const c = canvas.getContext('2d', { willReadFrequently: true });
    if (!c) return;
    // Where the bottom of its letters would be on the screen.
    c.font = `${fontWeight} ${fontSize} ${fontFamily}`;
    const line = document.createRange();
    line.selectNodeContents(el);
    const baseline = line.getBoundingClientRect().top + Math.round(c.measureText(text).fontBoundingBoxAscent);
    // Draw it bigger, to see which rows it covers, and so where its middle is.
    c.font = `${fontWeight} 100px ${fontFamily}`;
    c.fillText(text, 0, 140);
    const { data } = c.getImageData(0, 0, width, width);
    const rows: number[] = [];
    for (let i = 3; i < data.length; i += 4) if (data[i] > 60) rows.push(Math.floor(i / 4 / width));
    const middle = ((rows[0] + rows[rows.length - 1] + 1) / 2 - 140) / 100;
    const box = name.getBoundingClientRect();
    const size = parseFloat(fontSize);
    const move = (baseline + middle * size - (box.top + box.bottom) / 2) / size;
    if (Math.abs(move) < 0.2) name.style.transform = `translateY(${move.toFixed(3)}em)`; // more means it couldn't be measured
  }
</script>

{#snippet choice(icon: string, title: string, text: string, onclick: () => void, main = false)}
  <button class="choice" class:main {onclick}>
    <span class="choice-icon" aria-hidden="true">{icon}</span>
    <span class="choice-text"><b>{title}</b> <span>{text}</span></span>
    <span class="choice-arrow" aria-hidden="true">›</span>
  </button>
{/snippet}

<div class="screen">
  <header class="home-header">
    <h1 aria-label="Lift Tracker">
      <span class="lifter" aria-hidden="true">🏋️</span>
      <!-- The name in Roboto Bold, drawn so that it's the same size and shape on every phone. -->
      <svg class="wordmark" {@attach centerOnLifter} viewBox="0 -24 13923 1504" aria-hidden="true">
        <path fill="currentColor" d="M300 1215H937V1456H0V0H300V1215ZM1479 1456H1179V0H1479V1456ZM2684 861H2108V1456H1808V0H2756V243H2108V619H2684V861ZM4097 243H3651V1456H3351V243H2911V0H4097V243ZM5856 243H5410V1456H5110V243H4670V0H5856V243ZM6617 923H6378V1456H6078V0H6619Q6877 0 7017 115Q7157 230 7157 440Q7157 589 7092 688Q7028 788 6897 847L7212 1442V1456H6890L6617 923ZM6378 680H6620Q6733 680 6795 622Q6857 565 6857 464Q6857 361 6798 302Q6740 243 6619 243H6378V680ZM8258 1156H7732L7632 1456H7313L7855 0H8133L8678 1456H8359L8258 1156ZM7813 913H8177L7994 368L7813 913ZM9987 971Q9970 1206 9814 1341Q9657 1476 9401 1476Q9121 1476 8960 1288Q8800 1099 8800 770V681Q8800 471 8874 311Q8948 151 9086 66Q9223 -20 9405 -20Q9657 -20 9811 115Q9965 250 9989 494H9689Q9678 353 9610 290Q9543 226 9405 226Q9255 226 9180 334Q9106 441 9104 667V777Q9104 1013 9176 1122Q9247 1231 9401 1231Q9540 1231 9608 1168Q9677 1104 9687 971H9987ZM10691 872L10535 1040V1456H10235V0H10535V660L10667 479L11038 0H11407L10890 647L11422 1456H11065L10691 872ZM12462 825H11886V1215H12562V1456H11586V0H12560V243H11886V590H12462V825ZM13328 923H13089V1456H12789V0H13330Q13588 0 13728 115Q13868 230 13868 440Q13868 589 13804 688Q13739 788 13608 847L13923 1442V1456H13601L13328 923ZM13089 680H13331Q13444 680 13506 622Q13568 565 13568 464Q13568 361 13510 302Q13451 243 13330 243H13089V680Z" />
      </svg>
    </h1>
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
    <InstallCard again={exercises.length > 0} />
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

    {#if setup.code}
      <!-- A friend's setup link, on a phone that already has exercises. -->
      <div class="friend">
        <h2>Exercises from a friend</h2>
        {#if !friendStarted}<p class="muted">Get your friend’s exercises, pictures and routines. Yours stay as they are.</p>{/if}
        <FriendSetup
          code={setup.code}
          bind:started={friendStarted}
          onDone={() => {
            setup.code = null;
            friendStarted = false;
            onImported();
          }}
        />
        {#if !friendStarted}<button
          class="not-now"
          onclick={() => {
            forgetCode();
            setup.code = null;
          }}>No thanks</button
        >{/if}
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
    /* Fills the room beside the icons, with 1.5 times the space before the first icon as after the last one: 182px is
       everything else in the row, and the heading is 8.38 times as wide as its font size. */
    font-size: min((100vw - 182px) / 8.38, 2rem);
    display: flex;
    align-items: center;
    gap: 0.28em;
    flex: none;
    margin: 0;
    line-height: 1.3;
  }
  /* A set width, since each phone has its own emoji. */
  .lifter {
    width: 1.3em;
    text-align: center;
    white-space: nowrap;
  }
  .wordmark {
    display: block;
    width: 6.798em;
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
  .friend {
    margin-bottom: 16px;
    padding: 16px;
    background: var(--panel);
    border: 1px solid var(--info-line);
    border-radius: 14px;
  }
  .friend h2 {
    margin: 0 0 6px;
    font-size: 1.15rem;
  }
  .friend p {
    margin: 0 0 12px;
  }
  .not-now {
    display: block;
    margin: 6px auto -6px;
    padding: 8px;
    background: none;
    border: none;
    color: var(--muted);
    font-size: 0.88rem;
    text-decoration: underline;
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
