<script lang="ts">
  import { ask, tell } from './lib/dialog.svelte.ts';
  import { onMount } from 'svelte';
  import { db } from './lib/db.ts';
  import { fillMuscles, fillUsesWeight } from './lib/edit.ts';
  import type { Exercise, Routine } from './lib/types.ts';
  import { clearDraft, closeWorkout, loadDraft, newDraft, saveDraft, type Draft, type LogEntry } from './lib/workout.ts';
  import { autoBackup } from './lib/backup.ts';
  import { goBack, openLayer } from './lib/nav.svelte.ts';
  import { loadPrefs } from './lib/prefs.svelte.ts';
  import Dialog from './components/Dialog.svelte';
  import ExercisesScreen from './components/ExercisesScreen.svelte';
  import FaqScreen from './components/FaqScreen.svelte';
  import Home from './components/Home.svelte';
  import OtherRoutines from './components/OtherRoutines.svelte';
  import RoutineBrowser from './components/RoutineBrowser.svelte';
  import RoutineEditor from './components/RoutineEditor.svelte';
  import WorkoutScreen from './components/WorkoutScreen.svelte';
  import Summary from './components/Summary.svelte';
  import HistoryScreen from './components/HistoryScreen.svelte';
  import SettingsShell, { type SettingsTab } from './components/SettingsShell.svelte';

  /**
   * The start screen, and the screens opened from it. Every screen other than "home" sits on
   * one browser-history layer, so the back gesture returns to the start screen. Moving
   * between them (Other -> workout -> summary) reuses that layer.
   */
  type View = 'home' | 'other' | 'browse' | 'routines' | 'newRoutine' | 'workout' | 'summary' | 'history' | 'settings' | 'faq';

  let view = $state<View>('home');
  let settingsTab = $state<SettingsTab>('routines');
  let loaded = $state(false);
  let exercises = $state<Exercise[]>([]);
  let routines = $state<Routine[]>([]);
  let draft = $state<Draft | null>(null);
  let summary = $state<{ title: string; log: LogEntry[]; complete: boolean; routine: boolean } | null>(null);

  const exById = $derived(new Map(exercises.map((e) => [e.id!, e])));

  async function load() {
    await loadPrefs();
    await fillUsesWeight();
    await fillMuscles();
    exercises = await db.exercises.toArray();
    routines = await db.routines.orderBy('position').toArray();
    draft = (await loadDraft()) ?? null;
    loaded = true;
  }

  onMount(load);

  /** Show a screen over the start screen, or switch to it if one is already showing. */
  function show(v: Exclude<View, 'home'>) {
    if (view === 'home') {
      openLayer(() => {
        view = 'home';
        window.scrollTo({ top: 0 });
      });
    }
    view = v;
    window.scrollTo({ top: 0 });
  }

  async function start(d: Draft) {
    await saveDraft(d);
    draft = d;
    show('workout');
  }

  function startRoutine(r: Routine) {
    const queue = r.exerciseIds.filter((id) => exById.has(id) && !exById.get(id)!.hidden);
    if (queue.length === 0) {
      tell('No exercises yet', 'Add some to this routine in Settings, under Routines.');
      return;
    }
    start(newDraft(r.id!, r.name, queue));
  }

  async function closeNewRoutine(changed: boolean) {
    if (changed) await load();
    goBack();
  }

  function startSingle(ex: Exercise) {
    start(newDraft(null, ex.name, [ex.id!]));
  }

  async function discardDraft() {
    if (!draft) return;
    if (!(await ask({ title: 'Discard workout?', message: 'Exercises you finished stay saved.', ok: 'Discard', cancel: 'Keep it', danger: true }))) return;
    await closeWorkout(draft.workoutId, false);
    await clearDraft();
    draft = null;
  }

  function finished(title: string, log: LogEntry[], complete: boolean) {
    const routine = draft?.routineId != null;
    // Without a routine, a workout has a name only if it was one exercise.
    if (!routine) title = log.length === 1 ? log[0].name : '';
    draft = null;
    autoBackup(complete ? `After ${title || 'a workout'}` : 'After a workout ended early');
    if (log.length > 0) {
      summary = { title, log, complete, routine };
      show('summary');
    } else {
      goBack();
    }
  }

  function ended() {
    draft = null;
    autoBackup('After a workout ended early');
    goBack();
  }
</script>

{#if !loaded}
  <div class="screen"><p class="muted" style="text-align:center;margin-top:40vh">Loading…</p></div>
{:else if view === 'workout' && draft}
  <WorkoutScreen initial={draft} {exercises} onChange={(d) => (draft = d)} onFinished={finished} onEnded={ended} />
{:else if view === 'summary' && summary}
  <Summary title={summary.title} log={summary.log} complete={summary.complete} routine={summary.routine} onDone={goBack} />
{:else if view === 'browse'}
  <ExercisesScreen {exercises} busy={!!draft} onStart={startSingle} onChanged={load} />
{:else if view === 'routines'}
  <RoutineBrowser {routines} {exercises} busy={!!draft} onStart={startRoutine} onChanged={load} />
{:else if view === 'newRoutine'}
  <RoutineEditor routine={null} {exercises} otherNames={routines.map((r) => r.name)} templates={routines} backLabel="Home" onClose={closeNewRoutine} />
{:else if view === 'other'}
  <OtherRoutines {routines} onStart={startRoutine} />
{:else if view === 'history'}
  <HistoryScreen {exercises} />
{:else if view === 'faq'}
  <FaqScreen />
{:else if view === 'settings'}
  <SettingsShell bind:tab={settingsTab} {exercises} {routines} onChanged={load} onRestored={load} />
{:else}
  <Home
    {exercises}
    {routines}
    {draft}
    onStartRoutine={startRoutine}
    onOther={() => show('other')}
    onBrowse={() => show('browse')}
    onNewRoutine={() => show('newRoutine')}
    onBrowseRoutines={() => show('routines')}
    onResume={() => show('workout')}
    onDiscard={discardDraft}
    onImported={load}
    onFaq={() => show('faq')}
    onHistory={() => show('history')}
    onSettings={() => show('settings')}
  />
{/if}

<Dialog />
