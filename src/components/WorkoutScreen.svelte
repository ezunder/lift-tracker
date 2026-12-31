<script lang="ts">
  import { confirmBig } from '../lib/bigNumber.ts';
  import { ask, dialog, tell } from '../lib/dialog.svelte.ts';
  import { untrack } from 'svelte';
  import { closeOnEnter } from '../lib/dom.ts';
  import { describeSets, fmtDate, fmtNum } from '../lib/format.ts';
  import { chartMetric, getSessions, newRecord, wasDone, type Session } from '../lib/history.ts';
  import { keepScreenOn } from '../lib/wakeLock.ts';
  import { setColor, textOn } from '../lib/settings.ts';
  import { prefs } from '../lib/prefs.svelte.ts';
  import { fmtWeight, savedWeight, stepWeight } from '../lib/weight.ts';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import { setRemind } from '../lib/notes.ts';
  import type { Exercise, WorkoutNote } from '../lib/types.ts';
  import { clearDraft, closeWorkout, logSets, prefill, saveDraft, saveTodayNote, unlogSets, type Draft, type LogEntry } from '../lib/workout.ts';
  import { DragList } from '../lib/dragList.svelte.ts';
  import DragHandle from './DragHandle.svelte';
  import ExerciseGuide from './ExerciseGuide.svelte';
  import ExerciseSelect from './ExerciseSelect.svelte';
  import HistoryChart from './HistoryChart.svelte';
  import NoteDialog from './NoteDialog.svelte';

  let {
    initial,
    exercises,
    onChange,
    onFinished,
    onEnded,
  }: {
    initial: Draft;
    exercises: Exercise[];
    /** Called with every change, so leaving this screen and coming back carries on from here. */
    onChange: (d: Draft) => void;
    /** complete is false when the workout was ended before its last exercise. */
    onFinished: (title: string, log: LogEntry[], complete: boolean) => void;
    onEnded: () => void;
  } = $props();

  const colors = $derived(prefs.setColors);

  let d = $state<Draft>(untrack(() => $state.snapshot(initial)) as Draft);
  let sessions = $state<Session[]>([]);
  let sessionsFor = $state<number | null>(null);
  /** The note written for this exercise in this workout. */
  let today = $state<WorkoutNote | undefined>();
  let writing = $state(false);
  let toast = $state<{ text: string; undo?: () => void } | null>(null);
  let busy = $state(false);
  let showQueue = $state(false);

  // The Up next pop-up is a layer too, so the back gesture closes it rather than leaving the workout.
  function openQueue() {
    showQueue = true;
    openLayer(() => (showQueue = false));
  }

  const exById = $derived(new Map(exercises.map((e) => [e.id!, e])));
  const current = $derived(exById.get(d.queue[d.index]));
  const last = $derived(sessionsFor === current?.id ? sessions.findLast(wasDone) : undefined);
  /** Earlier notes to show, newest first. */
  const reminders = $derived(sessionsFor === current?.id ? sessions.flatMap((s) => (s.note?.remind ? [{ ...s.note, at: s.at }] : [])).reverse() : []);
  /** The chart also marks today's note. */
  const charted = $derived(today ? [...sessions, { workoutId: today.workoutId, at: today.at, sets: [], note: today }] : sessions);
  /** One exercise started on its own, so there's no progress to show. Adding another changes that. */
  const single = $derived(d.routineId === null && d.queue.length === 1);
  const isLast = $derived(d.index === d.queue.length - 1);
  const repStep = $derived(current?.measure === 'seconds' ? 5 : 1);
  const weighted = $derived(current?.usesWeight !== false);
  const metric = $derived(current ? chartMetric(current, sessions, d.sets ?? []) : 'reps');
  /** The sets as they will be saved: weight 0 for exercises that don't use weight. */
  const onScreen = (sets: { weight: number; reps: number }[]) => sets.map(({ weight, reps }) => ({ weight: weighted ? weight : 0, reps }));
  /** A new personal best in the sets on screen, shown as they're adjusted. */
  const record = $derived(current && sessionsFor === current.id && d.sets ? newRecord(current, sessions, onScreen(d.sets)) : null);

  // Once the sets are scrolled off the top, a button at the bottom goes back to them.
  let setsEl = $state<HTMLElement>();
  let doneEl = $state<HTMLElement>();
  let pastSets = $state(false);
  $effect(() => {
    if (!doneEl) return;
    const seen = new IntersectionObserver(([e]) => (pastSets = !e.isIntersecting && e.boundingClientRect.top < 0));
    seen.observe(doneEl);
    return () => seen.disconnect();
  });
  function backToSets() {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setsEl?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  }

  $effect(() => (prefs.keepScreenOn ? keepScreenOn() : undefined));

  const copy = () => $state.snapshot(d) as Draft;
  function persist() {
    saveDraft(copy());
    onChange(copy());
  }

  // An exercise deleted while this workout was in progress is skipped.
  $effect(() => {
    if (!current && d.index < d.queue.length) {
      untrack(() => {
        d.queue.splice(d.index, 1);
        d.sets = null;
        if (d.index >= d.queue.length) finishOrEnd();
        else persist();
      });
    }
  });

  // Load this exercise's history, and fill in the sets the first time it's shown.
  $effect(() => {
    const ex = current;
    // The same exercise can come twice in a row, so moving along the list also counts.
    void d.index;
    void d.queue.length;
    if (!ex) return;
    const workoutId = untrack(() => d.workoutId);
    let cancelled = false;
    getSessions(ex.id!).then((all) => {
      if (cancelled) return;
      const list = all.filter((s) => s.workoutId !== workoutId);
      sessions = list;
      today = all.find((s) => s.workoutId === workoutId)?.note;
      sessionsFor = ex.id!;
      if (!d.sets) {
        d.sets = prefill(ex, list.findLast(wasDone));
        persist();
      }
    });
    return () => {
      cancelled = true;
    };
  });

  /** w is a saved weight, in pounds. */
  function setWeight(i: number, w: number) {
    const sets = d.sets;
    if (!sets || !Number.isFinite(w)) return;
    w = Math.max(0, w);
    sets[i].weight = w;
    if (i > 0) sets[i].manual = true;
    for (let j = i + 1; j < sets.length && !sets[j].manual; j++) sets[j].weight = w;
    persist();
  }

  function setReps(i: number, r: number) {
    if (!d.sets || !Number.isFinite(r)) return;
    d.sets[i].reps = Math.max(0, Math.round(r));
    persist();
  }

  function addSet() {
    if (!d.sets) return;
    const lastSet = d.sets[d.sets.length - 1];
    d.sets.push({ weight: lastSet?.weight ?? 0, reps: lastSet?.reps ?? 10, manual: false });
    persist();
  }

  function removeSet() {
    if (!d.sets || d.sets.length <= 1) return;
    d.sets.pop();
    persist();
  }

  function sameWeight() {
    if (!d.sets?.length) return;
    const w = d.sets[0].weight;
    for (const s of d.sets) {
      s.weight = w;
      s.manual = false;
    }
    persist();
  }

  async function onNumber(e: Event & { currentTarget: HTMLInputElement }, i: number, key: 'weight' | 'reps') {
    const input = e.currentTarget;
    const typed = parseFloat(input.value);
    if (current && d.sets && Number.isFinite(typed) && typed >= 0) {
      const v = key === 'weight' ? savedWeight(typed) : Math.round(typed);
      const before = sessions.flatMap((s) => s.sets);
      if (await confirmBig(v, key, current, before, d.sets)) key === 'weight' ? setWeight(i, v) : setReps(i, v);
    }
    // Show what was saved, which may be rounded, or unchanged if the number wasn't used.
    const s = d.sets?.[i];
    if (s) input.value = key === 'weight' ? fmtWeight(s.weight) : fmtNum(s.reps);
  }

  async function finishOrEnd() {
    if (d.log.length === 0) {
      await closeWorkout(d.workoutId, false);
      await clearDraft();
      onEnded();
      return;
    }
    await closeWorkout(d.workoutId, true);
    await clearDraft();
    onFinished(d.title, $state.snapshot(d.log) as LogEntry[], true);
  }

  async function done() {
    // Not while a number is being asked about: it isn't in the sets yet.
    if (busy || dialog.open || !current || !d.sets) return;
    busy = true;
    try {
      const sets = onScreen(d.sets);
      const entry: LogEntry = { exerciseId: current.id!, name: current.name, measure: current.measure, sets, record };
      const next: Draft = { ...copy(), sets: null, index: d.index + 1, log: [...copy().log, entry] };
      const workoutId = await logSets(copy(), current.id!, sets, next);
      d = { ...next, workoutId };
      if (d.index >= d.queue.length) await finishOrEnd();
      else {
        onChange(copy());
        window.scrollTo({ top: 0 });
      }
    } catch (err) {
      tell("Couldn't save", String(err instanceof Error ? err.message : err));
    } finally {
      busy = false;
    }
  }

  /** The Skip button. A second tap while the first is still working does nothing. */
  async function skip() {
    if (busy) return;
    busy = true;
    try {
      await skipCurrent();
    } finally {
      busy = false;
    }
  }

  async function skipCurrent() {
    d.queue.splice(d.index, 1);
    d.sets = null;
    if (showQueue) await goBack();
    if (d.index >= d.queue.length) await finishOrEnd();
    else persist();
  }

  // ---------- Notes ----------

  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  function say(text: string, undo?: () => void) {
    clearTimeout(toastTimer);
    toast = { text, undo };
    toastTimer = setTimeout(() => (toast = null), 6000);
  }
  $effect(() => () => clearTimeout(toastTimer));

  function writeNote() {
    writing = true;
    openLayer(() => (writing = false));
  }

  async function saveNote(text: string, skip: boolean) {
    if (busy || !current) return;
    busy = true;
    try {
      const id = current.id!;
      d.workoutId = await saveTodayNote(copy(), id, text);
      onChange(copy());
      today = (await getSessions(id)).find((s) => s.workoutId === d.workoutId)?.note;
      await goBack();
      say(!text ? 'Note deleted.' : skip ? 'Note saved. Exercise skipped.' : 'Note saved.');
      if (skip) await skipCurrent();
    } catch (err) {
      tell("Couldn't save", String(err instanceof Error ? err.message : err));
    } finally {
      busy = false;
    }
  }

  function keepNote(id: number) {
    d.keptNotes = [...(d.keptNotes ?? []), id];
    persist();
    say("Kept. You'll see it next time too.");
  }

  async function remind(id: number, on: boolean) {
    await setRemind(id, on);
    const s = sessions.find((x) => x.note?.id === id);
    if (s?.note) s.note.remind = on;
  }

  async function dismissNote(id: number) {
    await remind(id, false);
    say('Dismissed. The note stays in your history.', () => {
      toast = null;
      remind(id, true);
    });
  }

  /** The exercises after this one, in the "Up next" list. */
  const later = $derived(d.queue.slice(d.index + 1));
  const drag = new DragList((from, to) => {
    const first = d.index + 1;
    d.queue.splice(first + to, 0, ...d.queue.splice(first + from, 1));
    persist();
  });

  function removeAt(i: number) {
    if (i <= d.index) return;
    d.queue.splice(i, 1);
    persist();
  }

  function addExercise(id: number) {
    d.queue.push(id);
    persist();
  }

  async function endWorkout() {
    if (!(await ask({ title: 'End workout?', message: "Exercises you've finished are saved.", ok: 'End workout', cancel: 'Keep going' }))) return;
    await closeWorkout(d.workoutId, false);
    await clearDraft();
    if (d.log.length > 0) onFinished(d.title, $state.snapshot(d.log) as LogEntry[], false);
    else onEnded();
  }

  /** Goes back to the exercise just done, taking back its saved sets so they can be changed. */
  async function previous() {
    if (busy || d.index === 0 || d.log.length === 0) return;
    busy = true;
    try {
      const entry = d.log[d.log.length - 1];
      const sets = entry.sets.map((s, i) => ({ ...s, manual: i > 0 && s.weight !== entry.sets[0].weight }));
      const prev = $state.snapshot({ ...d, index: d.index - 1, log: d.log.slice(0, -1), sets }) as Draft;
      const workoutId = await unlogSets(prev, entry.exerciseId);
      d = { ...prev, workoutId };
      onChange(copy());
      window.scrollTo({ top: 0 });
    } catch (err) {
      tell("Couldn't go back", String(err instanceof Error ? err.message : err));
    } finally {
      busy = false;
    }
  }
</script>

<div class="screen">
  <header>
    <button class="home" onclick={endWorkout}><span aria-hidden="true">‹</span> Home</button>
    <div class="workout-title">{single ? '' : d.title}</div>
    <button class="btn up-next" onclick={openQueue}>Up next</button>
  </header>

  {#if !single}
    <div class="pills">
      {#each d.queue as _, i (i)}
        <div class="pill" class:complete={i < d.index} class:active={i === d.index}></div>
      {/each}
    </div>
  {/if}

  {#if current}
    {#if !single}
      <div class="top-row">
        {#if d.index > 0}
          <button class="prev" onclick={previous} disabled={busy}>‹ Previous</button>
        {:else}<span></span>{/if}
        <div class="context muted">{d.index + 1} of {d.queue.length}</div>
        <span></span>
      </div>
    {/if}
    <h1 class="ex-name">{current.name}</h1>
    {#if current.notes}<div class="note">📝 {current.notes}</div>{/if}
    {#each reminders as n (n.id)}
      <div class="reminder">
        <div class="reminder-date"><span aria-hidden="true">◆</span> Note from {fmtDate(n.at)}</div>
        <div class="reminder-text">{n.text}</div>
        {#if !d.keptNotes?.includes(n.id!)}
          <div class="reminder-buttons">
            <button class="btn" onclick={() => keepNote(n.id!)}>Keep</button>
            <button class="btn" onclick={() => dismissNote(n.id!)}>Dismiss</button>
          </div>
        {/if}
      </div>
    {/each}
    <div class="last">
      {#if sessionsFor !== current.id}
        &nbsp;
      {:else if last}
        Last time ({fmtDate(last.at)}): {describeSets(last.sets, current.measure)}
      {:else}
        No history yet
      {/if}
    </div>

    {#if sessionsFor === current.id}
      {#key current.id}
        <HistoryChart sessions={charted} {metric} {colors} />
      {/key}
    {:else}
      <div class="chart-placeholder"></div>
    {/if}

    <div class="sets-head" class:no-weight={!weighted} bind:this={setsEl}>
      <span>Set</span>{#if weighted}<span>Weight ({prefs.weightUnit})</span>{/if}<span>{current.measure === 'seconds' ? 'Seconds' : 'Reps'}</span>
    </div>
    {#if d.sets}
      {#each d.sets as s, i (i)}
        <div class="set-row" class:no-weight={!weighted}>
          <span class="dot" style="background:{setColor(i, colors)}; color:{textOn(setColor(i, colors))}">{i + 1}</span>
          {#if weighted}
          <div class="ctl">
            <button aria-label="Less weight, set {i + 1}" onclick={() => setWeight(i, stepWeight(s.weight, -1))}>−</button>
            <input
              type="number"
              inputmode="decimal"
              step={prefs.weightStep}
              min="0"
              value={fmtWeight(s.weight)}
              aria-label="Set {i + 1} weight"
              enterkeyhint="done"
              onfocus={(e) => e.currentTarget.select()}
              onkeydown={closeOnEnter}
              onchange={(e) => onNumber(e, i, 'weight')}
            />
            <button aria-label="More weight, set {i + 1}" onclick={() => setWeight(i, stepWeight(s.weight, 1))}>+</button>
          </div>
          {/if}
          <div class="ctl">
            <button aria-label="Fewer, set {i + 1}" onclick={() => setReps(i, s.reps - repStep)}>−</button>
            <input
              type="number"
              inputmode="numeric"
              step={repStep}
              min="0"
              value={s.reps}
              aria-label="Set {i + 1} {current.measure}"
              enterkeyhint="done"
              onfocus={(e) => e.currentTarget.select()}
              onkeydown={closeOnEnter}
              onchange={(e) => onNumber(e, i, 'reps')}
            />
            <button aria-label="More, set {i + 1}" onclick={() => setReps(i, s.reps + repStep)}>+</button>
          </div>
        </div>
      {/each}
    {/if}

    {#if record}
      <div class="record" role="status">🏆 New best: {record}</div>
    {/if}

    <div class="set-actions">
      <button class="btn" onclick={addSet}>+ Set</button>
      <button class="btn" onclick={removeSet} disabled={(d.sets?.length ?? 0) <= 1}>− Set</button>
      {#if weighted}<button class="btn" onclick={sameWeight}>Same weight</button>{/if}
      {#if !(sessionsFor === current.id && today)}
        <button class="btn add-note" onclick={writeNote} disabled={busy || sessionsFor !== current.id}>+ Note <span aria-hidden="true">◆</span></button>
      {/if}
    </div>

    {#if sessionsFor === current.id && today}
      <div class="today">
        <span class="today-text"><b>Today's note:</b> {today.text}</span>
        <button onclick={writeNote} disabled={busy}>Edit</button>
      </div>
    {/if}

    <button class="btn btn-green btn-wide done" bind:this={doneEl} onclick={done} disabled={busy || !d.sets}>
      {isLast ? 'Finish workout ✓' : 'Done and next →'}
    </button>

    <section class="howto" aria-labelledby="howto-title">
      <h2 id="howto-title" class="howto-title">How to do it</h2>
      {#key current.id}
        <ExerciseGuide exercise={current} />
      {/key}
    </section>
  {/if}
</div>

{#if pastSets && current}
  <button class="to-sets" onclick={backToSets}>↑ Back to sets</button>
{/if}

{#if toast}
  <div class="toast" role="status">
    <span>{toast.text}</span>
    {#if toast.undo}<button onclick={() => toast?.undo?.()}>Undo</button>{/if}
  </div>
{/if}

{#if writing && current}
  <NoteDialog name={current.name} initial={today?.text ?? ''} onSave={saveNote} />
{/if}

{#if showQueue}
  <div class="overlay" role="dialog" aria-modal="true" aria-label="Up next">
    <button class="close" aria-label="Close" onclick={goBack}>✕</button>
    <h2>Up next</h2>
    <div class="queue-row">
      <span class="q-name">{current?.name ?? 'Unknown exercise'}</span>
      <span class="now">Now</span>
      <button class="btn small" onclick={skip} disabled={busy}>Skip</button>
    </div>
    <ol class="queue" class:dragging={drag.from >= 0} data-drag-list>
      {#each later as id, i (i)}
        {@const name = exById.get(id)?.name ?? 'Unknown exercise'}
        <li class="queue-row" class:held={drag.from === i} class:settling={drag.isSettling} style:transform={drag.offset(i)}>
          <span class="q-name">{name}</span>
          <button class="btn small" aria-label="Remove {name}" onclick={() => removeAt(d.index + 1 + i)}>✕</button>
          {#if later.length > 1}<DragHandle {drag} index={i} count={later.length} {name} />{/if}
        </li>
      {/each}
    </ol>
    <div class="add">
      <ExerciseSelect {exercises} onAdd={addExercise} />
    </div>
    <button class="btn btn-wide" style="margin-top:20px" onclick={goBack}>Done</button>
  </div>
{/if}

<style>
  header {
    display: grid;
    grid-template-columns: 1fr minmax(0, auto) 1fr;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
  }
  .home {
    justify-self: start;
    padding: 10px 8px 10px 0;
    background: none;
    border: none;
    color: var(--blue);
    font-size: 1rem;
    font-weight: 600;
    white-space: nowrap;
  }
  .home span {
    font-size: 1.4rem;
    line-height: 0;
    vertical-align: -1px;
  }
  .workout-title {
    overflow: hidden;
    font-weight: 700;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .up-next {
    justify-self: end;
    padding: 8px 12px;
    white-space: nowrap;
  }
  .pills {
    display: flex;
    gap: 5px;
    margin: 4px 0 10px;
  }
  .pill {
    flex: 1;
    height: 4px;
    border-radius: 4px;
    background: var(--panel-3);
  }
  .pill.active {
    background: var(--blue);
  }
  .pill.complete {
    background: var(--green);
  }
  .top-row {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 6px;
    min-height: 26px;
  }
  .context {
    text-align: center;
    font-size: 0.8rem;
  }
  .prev {
    justify-self: start;
    background: none;
    border: none;
    padding: 4px 0;
    color: var(--blue);
    font-size: 0.85rem;
    font-weight: 600;
  }
  .record {
    margin-top: 10px;
    padding: 8px 12px;
    border-radius: 10px;
    background: var(--warn-bg);
    border: 1px solid var(--warn-line);
    color: var(--warn-text);
    font-weight: 700;
    text-align: center;
  }
  .ex-name {
    text-align: center;
    color: var(--green-text);
    font-size: 1.9rem;
    line-height: 1.1;
    margin: 2px 0 4px;
  }
  .note {
    text-align: center;
    font-size: 0.85rem;
    color: var(--muted);
    margin-bottom: 2px;
  }
  .last {
    text-align: center;
    color: var(--cyan);
    font-size: 0.95rem;
    margin-bottom: 10px;
  }
  .reminder {
    margin: 0 0 8px;
    padding: 9px 12px;
    background: var(--note-bg);
    border: 1px solid var(--note-line);
    border-radius: 12px;
    font-size: 0.95rem;
  }
  .reminder-date {
    color: var(--note);
    font-size: 0.78rem;
    font-weight: 700;
  }
  .reminder-text,
  .today-text {
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
  .reminder-buttons {
    display: flex;
    gap: 8px;
    margin-top: 8px;
  }
  .reminder-buttons .btn {
    flex: 1;
    padding: 9px;
    font-size: 0.9rem;
  }
  .add-note {
    color: var(--note);
    border-color: var(--note-line);
  }
  .today {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 12px;
    padding-left: 10px;
    border-left: 3px solid var(--note);
    font-size: 0.93rem;
  }
  .today-text {
    flex: 1;
    min-width: 0;
  }
  .today b {
    color: var(--note);
  }
  .today button,
  .toast button {
    background: none;
    border: none;
    padding: 9px;
    color: var(--blue);
    font-weight: 700;
  }
  .toast {
    position: fixed;
    left: 14px;
    right: 14px;
    bottom: calc(16px + env(safe-area-inset-bottom));
    z-index: 60;
    max-width: 440px;
    min-height: 48px;
    margin: 0 auto;
    padding: 4px 6px 4px 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: var(--panel-2);
    border: 1px solid var(--line-2);
    border-radius: 12px;
    font-size: 0.92rem;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
  }
  .chart-placeholder {
    height: 222px;
  }
  .sets-head,
  .set-row {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) minmax(0, 1fr);
    gap: 8px;
    align-items: center;
  }
  .sets-head.no-weight,
  .set-row.no-weight {
    grid-template-columns: 30px minmax(0, 1fr);
  }
  .to-sets {
    position: fixed;
    left: 50%;
    bottom: calc(16px + env(safe-area-inset-bottom));
    transform: translateX(-50%);
    z-index: 40;
    padding: 12px 22px;
    border: none;
    border-radius: 999px;
    background: var(--green);
    color: #fff;
    font-weight: 800;
    white-space: nowrap;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.5);
  }
  .sets-head {
    scroll-margin-top: 14px;
    margin-top: 16px;
    font-size: 0.75rem;
    color: var(--dim);
    text-align: center;
    padding-bottom: 4px;
    border-bottom: 1px solid var(--line);
  }
  .set-row {
    padding: 7px 0;
    border-bottom: 1px solid var(--line-soft);
  }
  .dot {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    color: #111;
    font-weight: 800;
    font-size: 0.8rem;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .ctl {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .ctl button {
    flex: none;
    width: 38px;
    height: 38px;
    border-radius: 9px;
    background: var(--panel-2);
    border: 1px solid var(--line-2);
    font-size: 1.3rem;
    line-height: 1;
    padding: 0;
  }
  .ctl input {
    flex: 1;
    min-width: 0;
    width: 100%;
    height: 38px;
    text-align: center;
    background: var(--panel);
    border: 1px solid var(--line-2);
    border-radius: 8px;
    font-size: 1.15rem;
    font-weight: 700;
    color: var(--number);
    -moz-appearance: textfield;
    appearance: textfield;
  }
  .ctl input::-webkit-outer-spin-button,
  .ctl input::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  .set-actions {
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }
  .set-actions .btn {
    /* Widths follow the text, so all four fit on one line. */
    flex: 1 1 auto;
    font-size: 0.9rem;
    padding: 9px 4px;
    white-space: nowrap;
  }
  .done {
    margin-top: 12px;
    padding: 15px;
    font-size: 1.35rem;
    font-weight: 900;
    border-radius: 14px;
  }
  .howto {
    margin-top: 40px;
    padding-top: 18px;
    border-top: 1px solid var(--line-2);
    /* Room for the Back to sets button under the last link. */
    padding-bottom: calc(64px + env(safe-area-inset-bottom));
  }
  .howto-title {
    font-size: 1.05rem;
    margin: 0 0 6px;
    color: var(--text-2);
  }
  .overlay {
    position: fixed;
    inset: 0;
    background: var(--overlay);
    z-index: 100;
    overflow-y: auto;
    padding: calc(env(safe-area-inset-top) + 24px) 20px calc(env(safe-area-inset-bottom) + 24px);
  }
  .overlay h2 {
    margin: 0 40px 12px 0;
  }
  .close {
    position: absolute;
    top: calc(env(safe-area-inset-top) + 12px);
    right: 14px;
    background: none;
    border: none;
    color: var(--red);
    font-size: 1.8rem;
    font-weight: 700;
  }
  .queue {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  .queue .held {
    border-radius: 10px;
  }
  .queue-row {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-inline: -10px;
    padding: 10px;
    border-bottom: 1px solid var(--line-soft);
  }
  .q-name {
    flex: 1;
    font-weight: 600;
  }
  .now {
    color: var(--cyan);
    font-size: 0.8rem;
    font-weight: 700;
  }
  .btn.small {
    padding: 6px 10px;
    min-width: 38px;
  }
  .add {
    margin-top: 16px;
  }
</style>
