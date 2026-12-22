<script lang="ts">
  import BodyDiagram from './BodyDiagram.svelte';
  import { hasMuscles, musclesText } from '../lib/muscles.ts';
  import { ask, tell } from '../lib/dialog.svelte.ts';
  import { untrack } from 'svelte';
  import { closeOnEnter } from '../lib/dom.ts';
  import { getPhotos } from '../lib/edit.ts';
  import { describeSets, fmtDate, fmtNum } from '../lib/format.ts';
  import { chartMetric, getSessions, newRecord, type Session } from '../lib/history.ts';
  import { keepScreenOn } from '../lib/wakeLock.ts';
  import { setColor, textOn } from '../lib/settings.ts';
  import { prefs } from '../lib/prefs.svelte.ts';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import type { Exercise } from '../lib/types.ts';
  import { clearDraft, closeWorkout, logSets, prefill, saveDraft, unlogSets, type Draft, type LogEntry } from '../lib/workout.ts';
  import ExerciseSelect from './ExerciseSelect.svelte';
  import HistoryChart from './HistoryChart.svelte';

  let {
    initial,
    exercises,
    onFinished,
    onEnded,
  }: {
    initial: Draft;
    exercises: Exercise[];
    /** complete is false when the workout was ended before its last exercise. */
    onFinished: (title: string, log: LogEntry[], complete: boolean) => void;
    onEnded: () => void;
  } = $props();

  const colors = $derived(prefs.setColors);

  let d = $state<Draft>(untrack(() => $state.snapshot(initial)) as Draft);
  let sessions = $state<Session[]>([]);
  let sessionsFor = $state<number | null>(null);
  let busy = $state(false);
  let info = $state<'video' | 'instructions' | 'tips' | 'muscles' | null>(null);
  let showQueue = $state(false);

  // Pop-ups are layers too, so the back gesture closes them rather than leaving the workout.
  function openInfo(kind: 'video' | 'instructions' | 'tips' | 'muscles') {
    info = kind;
    openLayer(() => (info = null));
  }
  function openQueue() {
    showQueue = true;
    openLayer(() => (showQueue = false));
  }

  const exById = $derived(new Map(exercises.map((e) => [e.id!, e])));
  const current = $derived(exById.get(d.queue[d.index]));
  const last = $derived(sessionsFor === current?.id ? sessions.at(-1) : undefined);
  const isLast = $derived(d.index === d.queue.length - 1);
  const repStep = $derived(current?.measure === 'seconds' ? 5 : 1);
  const weighted = $derived(current?.usesWeight !== false);
  const showBody = $derived(!!current && hasMuscles(current));
  const metric = $derived(current ? chartMetric(current, sessions, d.sets ?? []) : 'reps');
  let photoUrls = $state<string[]>([]);
  /** The sets as they will be saved: weight 0 for exercises that don't use weight. */
  const onScreen = (sets: { weight: number; reps: number }[]) => sets.map(({ weight, reps }) => ({ weight: weighted ? weight : 0, reps }));
  /** A new personal best in the sets on screen, shown as they're adjusted. */
  const record = $derived(current && sessionsFor === current.id && d.sets ? newRecord(current, sessions, onScreen(d.sets)) : null);

  $effect(() => (prefs.keepScreenOn ? keepScreenOn() : undefined));

  function persist() {
    saveDraft($state.snapshot(d) as Draft);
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

  // This exercise's photos, shown with its instructions.
  $effect(() => {
    const id = current?.id;
    if (id == null) return;
    let urls: string[] = [];
    let cancelled = false;
    getPhotos(id).then((list) => {
      if (cancelled) return;
      urls = list.map((p) => URL.createObjectURL(p.blob));
      photoUrls = urls;
    });
    return () => {
      cancelled = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
      photoUrls = [];
    };
  });

  // Load this exercise's history, and fill in the sets the first time it's shown.
  $effect(() => {
    const ex = current;
    if (!ex) return;
    const workoutId = untrack(() => d.workoutId);
    let cancelled = false;
    getSessions(ex.id!).then((all) => {
      if (cancelled) return;
      const list = all.filter((s) => s.workoutId !== workoutId);
      sessions = list;
      sessionsFor = ex.id!;
      if (!d.sets) {
        d.sets = prefill(ex, list.at(-1));
        persist();
      }
    });
    return () => {
      cancelled = true;
    };
  });

  const round1 = (n: number) => Math.round(n * 10) / 10;

  function setWeight(i: number, w: number) {
    const sets = d.sets;
    if (!sets || !Number.isFinite(w)) return;
    w = Math.max(0, round1(w));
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

  function onNumber(e: Event & { currentTarget: HTMLInputElement }, old: number, apply: (v: number) => void) {
    const v = parseFloat(e.currentTarget.value);
    if (!Number.isFinite(v)) e.currentTarget.value = fmtNum(old);
    else apply(v);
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
    if (busy || !current || !d.sets) return;
    busy = true;
    try {
      const sets = onScreen(d.sets);
      d.workoutId = await logSets($state.snapshot(d) as Draft, current.id!, sets);
      d.log.push({ exerciseId: current.id!, name: current.name, measure: current.measure, sets, record });
      d.sets = null;
      d.index++;
      if (d.index >= d.queue.length) await finishOrEnd();
      else {
        persist();
        window.scrollTo({ top: 0 });
      }
    } catch (err) {
      tell("Couldn't save", String(err instanceof Error ? err.message : err));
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

  function move(i: number, delta: number) {
    const j = i + delta;
    if (j <= d.index || j >= d.queue.length) return;
    [d.queue[i], d.queue[j]] = [d.queue[j], d.queue[i]];
    persist();
  }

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
      d.workoutId = await unlogSets(d.workoutId, entry.exerciseId);
      d.log.pop();
      d.index--;
      d.sets = entry.sets.map((s, i) => ({ ...s, manual: i > 0 && s.weight !== entry.sets[0].weight }));
      persist();
      window.scrollTo({ top: 0 });
    } finally {
      busy = false;
    }
  }

  function youtubeId(url: string): string | null {
    if (!url) return null;
    const m = url.match(/^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/);
    if (m && m[7].length === 11) return m[7];
    return url.includes('shorts/') ? url.split('shorts/')[1].substring(0, 11) : null;
  }
</script>

<div class="screen">
  <div class="pills">
    {#each d.queue as _, i (i)}
      <div class="pill" class:complete={i < d.index} class:active={i === d.index}></div>
    {/each}
  </div>

  {#if current}
    <div class="top-row">
      {#if d.index > 0}
        <button class="prev" onclick={previous} disabled={busy}>‹ Previous</button>
      {:else}<span></span>{/if}
      <div class="context muted">{d.title} · {d.index + 1} of {d.queue.length}</div>
      <span></span>
    </div>
    <h1 class="ex-name">{current.name}</h1>
    {#if current.notes}<div class="note">📝 {current.notes}</div>{/if}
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
        <HistoryChart {sessions} {metric} {colors} />
      {/key}
    {:else}
      <div class="chart-placeholder"></div>
    {/if}

    <div class="sets-head" class:no-weight={!weighted}>
      <span>Set</span>{#if weighted}<span>Weight (lb)</span>{/if}<span>{current.measure === 'seconds' ? 'Seconds' : 'Reps'}</span>
    </div>
    {#if d.sets}
      {#each d.sets as s, i (i)}
        <div class="set-row" class:no-weight={!weighted}>
          <span class="dot" style="background:{setColor(i, colors)}; color:{textOn(setColor(i, colors))}">{i + 1}</span>
          {#if weighted}
          <div class="ctl">
            <button aria-label="Less weight, set {i + 1}" onclick={() => setWeight(i, s.weight - prefs.weightStep)}>−</button>
            <input
              type="number"
              inputmode="decimal"
              step={prefs.weightStep}
              min="0"
              value={fmtNum(s.weight)}
              aria-label="Set {i + 1} weight"
              enterkeyhint="done"
              onfocus={(e) => e.currentTarget.select()}
              onkeydown={closeOnEnter}
              onchange={(e) => onNumber(e, s.weight, (v) => setWeight(i, v))}
            />
            <button aria-label="More weight, set {i + 1}" onclick={() => setWeight(i, s.weight + prefs.weightStep)}>+</button>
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
              onchange={(e) => onNumber(e, s.reps, (v) => setReps(i, v))}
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
    </div>

    <button class="btn btn-green btn-wide done" onclick={done} disabled={busy || !d.sets}>
      {isLast ? 'Finish workout ✓' : 'Done and next →'}
    </button>

    <div class="info-row" class:with-body={showBody}>
      {#if showBody}
        <button class="body-btn" aria-label="Muscles worked" onclick={() => openInfo('muscles')}>
          <BodyDiagram primary={current.primaryMuscles} secondary={current.secondaryMuscles} />
        </button>
      {/if}
      <div class="info-grid">
      <button class="btn" onclick={() => openInfo('video')} disabled={!youtubeId(current.youtubeUrl)}>Video</button>
      <button class="btn" onclick={() => openInfo('instructions')} disabled={!current.instructions && photoUrls.length === 0}>Instructions</button>
      <button class="btn" onclick={() => openInfo('tips')} disabled={!current.tips}>Tips</button>
      {#if current.url}
        <a class="btn link" href={current.url} target="_blank" rel="noopener noreferrer">Link</a>
      {:else}
        <button class="btn" disabled>Link</button>
      {/if}
      </div>
    </div>

    <div class="bottom">
      <button class="btn" onclick={openQueue}>Up next · edit</button>
      <button class="end" onclick={endWorkout}>End workout</button>
    </div>
  {/if}
</div>

{#if info && current}
  <div class="overlay" role="dialog" aria-modal="true" aria-label={info}>
    <button class="close" aria-label="Close" onclick={goBack}>✕</button>
    <h2>{current.name}</h2>
    {#if info === 'video'}
      {#if navigator.onLine}
        <iframe
          class="video"
          title="{current.name} video"
          src="https://www.youtube-nocookie.com/embed/{youtubeId(current.youtubeUrl)}?rel=0&autoplay=1"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowfullscreen
        ></iframe>
      {:else}
        <p class="muted">Videos need an internet connection.</p>
      {/if}
    {:else if info === 'muscles'}
      <div class="body-big">
        <BodyDiagram primary={current.primaryMuscles} secondary={current.secondaryMuscles} labels />
      </div>
      {#if current.primaryMuscles?.length}
        <p class="muscles"><span class="swatch primary"></span><strong>Primary:</strong> {musclesText(current.primaryMuscles)}</p>
      {/if}
      {#if current.secondaryMuscles?.length}
        <p class="muscles"><span class="swatch secondary"></span><strong>Secondary:</strong> {musclesText(current.secondaryMuscles)}</p>
      {/if}
      <p class="muted change-hint">Change these in Settings › Exercises.</p>
    {:else if info === 'tips'}
      <h3>Tips</h3>
      <div class="text">{current.tips}</div>
    {:else}
      {#each photoUrls as url, i (url)}
        <img class="photo" src={url} alt="{current.name}, photo {i + 1}" />
      {/each}
      {#if current.instructions}
        <h3>Instructions</h3>
        <div class="text">{current.instructions}</div>
      {/if}
    {/if}
  </div>
{/if}

{#if showQueue}
  <div class="overlay" role="dialog" aria-modal="true" aria-label="Up next">
    <button class="close" aria-label="Close" onclick={goBack}>✕</button>
    <h2>Up next</h2>
    <ol class="queue">
      {#each d.queue as id, i (i)}
        {#if i >= d.index}
          <li>
            <span class="q-name">{exById.get(id)?.name ?? 'Unknown exercise'}</span>
            {#if i === d.index}
              <span class="now">Now</span>
              <button class="btn small" onclick={skipCurrent}>Skip</button>
            {:else}
              <button class="btn small" aria-label="Move up" onclick={() => move(i, -1)} disabled={i === d.index + 1}>↑</button>
              <button class="btn small" aria-label="Move down" onclick={() => move(i, 1)} disabled={i === d.queue.length - 1}>↓</button>
              <button class="btn small" aria-label="Remove" onclick={() => removeAt(i)}>✕</button>
            {/if}
          </li>
        {/if}
      {/each}
    </ol>
    <div class="add">
      <ExerciseSelect {exercises} onAdd={addExercise} />
    </div>
    <button class="btn btn-wide" style="margin-top:20px" onclick={goBack}>Done</button>
  </div>
{/if}

<style>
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
  .sets-head {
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
    flex: 1;
    font-size: 0.9rem;
    padding: 9px 4px;
  }
  .done {
    margin-top: 18px;
    padding: 15px;
    font-size: 1.35rem;
    font-weight: 900;
    border-radius: 14px;
  }
  .info-row {
    margin-top: 18px;
  }
  .info-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
  }
  .info-row.with-body {
    display: grid;
    grid-template-columns: 128px minmax(0, 1fr);
    gap: 10px;
    align-items: stretch;
  }
  .with-body .info-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .body-btn {
    background: var(--panel);
    border: 1px solid var(--line-2);
    border-radius: 10px;
    padding: 6px 4px;
    height: 128px;
  }
  .body-big {
    max-width: 380px;
    margin: 8px auto 14px;
  }
  .muscles {
    margin: 6px 0;
    color: var(--text-2);
  }
  .swatch {
    display: inline-block;
    width: 12px;
    height: 12px;
    border-radius: 3px;
    margin-right: 8px;
    vertical-align: -1px;
  }
  .swatch.primary {
    background: var(--muscle-primary);
  }
  .swatch.secondary {
    background: var(--muscle-secondary);
  }
  .change-hint {
    font-size: 0.85rem;
  }
  .info-grid .btn {
    font-size: 0.82rem;
    padding: 9px 2px;
    text-align: center;
  }
  .link {
    text-decoration: none;
  }
  .bottom {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 18px;
    padding-bottom: env(safe-area-inset-bottom);
  }
  .end {
    background: none;
    border: none;
    color: var(--dim);
    text-decoration: underline;
    font-size: 0.85rem;
    padding: 10px 0;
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
  .text {
    white-space: pre-wrap;
    line-height: 1.55;
    color: var(--text-2);
  }
  .video {
    width: 100%;
    max-width: 420px;
    aspect-ratio: 9 / 16;
    border: 0;
    border-radius: 12px;
    display: block;
    margin: 0 auto;
  }
  .queue {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  .queue li {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 0;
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
  .photo {
    display: block;
    width: 100%;
    max-width: 480px;
    margin: 0 auto 12px;
    border-radius: 12px;
  }
</style>
