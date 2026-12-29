<script lang="ts">
  // Flip through the exercises and see the muscles each one works. Opened from the start screen to
  // read about one or start it, and in Settings (with onEdit) to edit them.
  import { onMount, tick } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { fmtDate } from '../lib/format.ts';
  import { lastDoneByExercise } from '../lib/history.ts';
  import { hasMuscles, muscleLabel } from '../lib/muscles.ts';
  import { organize, SORTS, type ExerciseSort } from '../lib/organize.ts';
  import { prefs, saveSort } from '../lib/prefs.svelte.ts';
  import type { Exercise } from '../lib/types.ts';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import BodyDiagram from './BodyDiagram.svelte';
  import ExerciseGuide from './ExerciseGuide.svelte';
  import ScreenHeader from './ScreenHeader.svelte';

  let {
    exercises,
    sortKey,
    busy = false,
    onStart,
    onEdit,
    onNew,
    search = $bindable(''),
    chosen = $bindable(),
    showHidden = $bindable(false),
  }: {
    exercises: Exercise[];
    /** Which remembered order to use. */
    sortKey: 'singleSort' | 'exercisesSort';
    /** A workout is in progress, so another can't be started. */
    busy?: boolean;
    onStart?: (ex: Exercise) => void;
    onEdit?: (ex: Exercise) => void;
    onNew?: () => void;
    search?: string;
    /** The id of the exercise last picked. */
    chosen?: number;
    showHidden?: boolean;
  } = $props();

  /** While typing a search, the figure makes room for the results and the keyboard. */
  let typing = $state(false);
  let last = $state(new Map<number, number>());
  let listEl = $state<HTMLElement>();
  let searchEl = $state<HTMLInputElement>();

  onMount(async () => {
    showCurrent();
    last = await lastDoneByExercise();
  });

  const sort = $derived(prefs[sortKey]);
  const hiddenCount = $derived(exercises.filter((ex) => ex.hidden).length);
  const visible = $derived(exercises.filter((ex) => showHidden || !ex.hidden));
  const sections = $derived(organize(visible, sort, search, last));
  const order = $derived(sections.flatMap((s) => s.list));
  /** The chosen exercise, or the first one listed when nothing is chosen or a search leaves it out. */
  const index = $derived(Math.max(0, order.findIndex((ex) => ex.id === chosen)));
  const current = $derived(order[index]);

  async function showCurrent() {
    await tick();
    listEl?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }

  function choose(ex: Exercise, slide = 0) {
    direction = slide;
    chosen = ex.id;
    searchEl?.blur();
    showCurrent();
  }

  /** Previous or next exercise, going round from the last to the first. */
  const step = (delta: number) => choose(order[(index + delta + order.length) % order.length], delta);

  /** A tap on a row picks it. In Settings, a tap on the picked row (the one with Edit) opens it. */
  function tapRow(ex: Exercise) {
    if (onEdit && ex === current && !typing) return onEdit(ex);
    released = 0;
    // Further down the list slides forward, further up slides back. A search result just appears.
    choose(ex, typing ? 0 : Math.sign(order.indexOf(ex) - index));
  }

  async function sortBy(to: ExerciseSort) {
    direction = 0;
    chosen = current?.id;
    await saveSort(sortKey, to);
    showCurrent();
  }

  /** The small print of a row: the muscle group when there are no headings, and when it was last done. */
  function detail(ex: Exercise): string {
    const t = last.get(ex.id!);
    const when = t ? fmtDate(t) : sort === 'recent' ? 'not yet' : '';
    return [sort === 'group' ? '' : ex.muscleGroup, when].filter(Boolean).join(' · ');
  }

  /** The exercise whose "How to do it" page is open, over the list. */
  let reading = $state<Exercise | null>(null);
  function read(ex: Exercise) {
    reading = ex;
    openLayer(() => (reading = null));
  }
  async function startRead(ex: Exercise) {
    await goBack();
    onStart?.(ex);
  }

  // Arrows, swipes and taps on the list slide the old figure out and the new one in.
  /** 1: the next figure comes in from the right. -1: the previous one, from the left. 0: no slide. */
  let direction = 0;
  /** How far a finger has dragged the figure sideways. */
  let drag = $state(0);
  let dragging = $state(false);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = () => (direction && !calm.matches ? 240 : 0);

  function slideIn(_: Element) {
    const from = direction * 100;
    return { duration: duration(), easing: cubicOut, css: (_t: number, u: number) => `transform: translateX(${from * u}%)` };
  }
  function slideOut(_: Element) {
    const to = -direction * 100;
    const start = released;
    return { duration: duration(), easing: cubicOut, css: (t: number, u: number) => `transform: translateX(calc(${start * t}px + ${to * u}%))` };
  }

  // A sideways swipe on the figure or the names changes the exercise.
  let from: { x: number; y: number } | null = null;
  /** Where the finger let go, so the old figure slides on from there. */
  let released = 0;
  function touchStart(e: TouchEvent) {
    from = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    if (!from) stopDrag();
  }
  function touchMove(e: TouchEvent) {
    if (!from) return;
    const dx = e.touches[0].clientX - from.x;
    const dy = e.touches[0].clientY - from.y;
    if (!dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) dragging = true;
    if (dragging) drag = dx;
  }
  function touchEnd() {
    const dx = drag;
    from = null;
    stopDrag();
    if (Math.abs(dx) > 40) {
      released = dx;
      step(dx < 0 ? 1 : -1);
    }
  }
  function stopDrag() {
    dragging = false;
    drag = 0;
  }
  function arrow(delta: number) {
    released = 0;
    step(delta);
  }
</script>

{#snippet muscleList(kind: 'primary' | 'secondary', title: string, ids: string[] = [])}
  {#if ids.length}
    <h3><span class="swatch {kind}"></span>{title}</h3>
    <ul>
      {#each ids as id (id)}<li>{muscleLabel(id).replace('& ', '&\u00a0')}</li>{/each}
    </ul>
  {/if}
{/snippet}

{#snippet startButton(start: () => void)}
  <button class="btn btn-green" disabled={busy} onclick={start}>{busy ? 'Workout in progress' : 'Start this exercise'}</button>
{/snippet}

{#snippet newButton()}
  <button class="btn btn-primary new" aria-label="New exercise" onclick={onNew}>+ New</button>
{/snippet}

<div class="screen browser" class:tabs={onEdit}>
  <ScreenHeader title="EXERCISES" action={onNew ? newButton : undefined} />

  {#if onEdit ? exercises.length === 0 : visible.length === 0}
    <p class="muted">{onEdit ? 'No exercises yet. Tap "+ New" to add one.' : 'No exercises to show. Add some in Settings, under Exercises.'}</p>
  {:else}
    {#if current && !typing}
      <div class="switcher">
        <button class="btn arrow" aria-label="Previous exercise" onclick={() => arrow(-1)}>‹</button>
        <div class="now" aria-live="polite">
          <h2>{current.name}</h2>
          <span class="muted">{index + 1} of {order.length}</span>
        </div>
        <button class="btn arrow" aria-label="Next exercise" onclick={() => arrow(1)}>›</button>
      </div>

      <div class="body-row" role="presentation" ontouchstart={touchStart} ontouchmove={touchMove} ontouchend={touchEnd} ontouchcancel={() => ((from = null), stopDrag())}>
        {#key current}
          <div class="slide" class:dragging style:transform={drag ? `translateX(${drag}px)` : undefined} in:slideIn out:slideOut>
            <div class="muscles">
              {#if hasMuscles(current)}
                {@render muscleList('primary', 'Primary:', current.primaryMuscles)}
                {@render muscleList('secondary', 'Secondary:', current.secondaryMuscles)}
              {:else}
                <p class="muted">No muscles chosen yet. {onEdit ? 'Tap Edit to pick them.' : 'Pick them in Settings, under Exercises.'}</p>
              {/if}
            </div>
            <div class="figure">
              <BodyDiagram primary={current.primaryMuscles} secondary={current.secondaryMuscles} labels />
            </div>
          </div>
        {/key}
      </div>
    {/if}

    <div class="find">
      <input
        class="input"
        type="search"
        placeholder="Search"
        aria-label="Search exercises"
        enterkeyhint="done"
        bind:this={searchEl}
        bind:value={search}
        onfocus={() => (typing = true)}
        onblur={() => {
          typing = false;
          showCurrent();
        }}
        onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <select class="input" aria-label="Order" value={sort} onchange={(e) => sortBy(e.currentTarget.value as ExerciseSort)}>
        {#each SORTS as s (s.id)}<option value={s.id}>{s.label}</option>{/each}
      </select>
    </div>
    {#if onEdit && hiddenCount > 0}
      <label class="show-hidden"><input type="checkbox" bind:checked={showHidden} /> Show {hiddenCount} hidden</label>
    {/if}

    <!-- Keeps the search box focused until a tap lands, so the row doesn't move out from under it. -->
    <div class="list" role="presentation" bind:this={listEl} onmousedown={(e) => typing && e.preventDefault()}>
      {#each sections as sec (sec.name)}
        {#if sec.name}<h3 class="group-title">{sec.name}</h3>{/if}
        {#each sec.list as ex (ex.id)}
          <button class="list-row" class:on={ex === current} aria-current={ex === current ? 'true' : undefined} onclick={() => tapRow(ex)}>
            {#if onEdit}
              <span class="grow">
                {ex.name}
                {#if sort !== 'group'}<span class="meta sub">{detail(ex)}</span>{/if}
              </span>
              {#if ex.usesWeight === false}<span class="badge">no weight</span>{/if}
              {#if ex.measure === 'seconds'}<span class="badge">seconds</span>{/if}
              {#if ex.hidden}<span class="badge">hidden</span>{/if}
              {#if ex === current && !typing}<span class="edit">Edit</span>{/if}
            {:else}
              <span class="grow">{ex.name}</span>
              <span class="meta">{detail(ex)}</span>
            {/if}
          </button>
        {/each}
      {:else}
        <p class="muted none">{search.trim() ? `No exercises match "${search.trim()}".` : 'All your exercises are hidden.'}</p>
      {/each}
    </div>

    {#if onStart && current && !typing}
      <div class="start">
        <button class="btn btn-primary" onclick={() => read(current)}>How to do it</button>
        {@render startButton(() => onStart(current))}
      </div>
    {/if}
  {/if}
</div>

{#if reading}
  {@const ex = reading}
  <div class="reading" role="dialog" aria-modal="true" aria-label="How to do {ex.name}">
    <div class="page">
      <div class="screen">
        <ScreenHeader title="HOW TO DO IT" backLabel="Back" />
        <h2>{ex.name}</h2>
        <ExerciseGuide exercise={ex} />
      </div>
    </div>
    <div class="start">{@render startButton(() => startRead(ex))}</div>
  </div>
{/if}

<style>
  /* Fills the phone's screen: the figure stays put and only the list scrolls. */
  .browser {
    display: flex;
    flex-direction: column;
    height: calc(100dvh - env(safe-area-inset-top));
    min-height: 520px;
    padding-bottom: 0;
  }
  /* In Settings the tabs sit below the list. */
  .browser.tabs {
    padding-bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom));
  }
  .new {
    padding: 8px 12px;
    white-space: nowrap;
  }
  .switcher {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .now {
    flex: 1;
    min-width: 0;
    text-align: center;
  }
  .now h2 {
    margin: 0;
    font-size: 1.3rem;
    line-height: 1.15;
    color: var(--green-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .now span {
    font-size: 0.8rem;
  }
  .arrow {
    flex: none;
    width: 48px;
    height: 48px;
    padding: 0;
    font-size: 1.7rem;
    line-height: 1;
  }
  /* Out to both edges of the screen, so what slides goes right off it. */
  .body-row {
    flex: none;
    display: grid;
    margin: 6px -14px 10px;
    overflow: hidden;
    touch-action: pan-y;
  }
  /* Muscle names on the left, the figure on the right. The old and new share one spot while they slide. */
  .slide {
    grid-area: 1 / 1;
    min-width: 0;
    display: grid;
    grid-template-columns: 98px minmax(0, 1fr);
    padding-left: 14px;
    transition: transform 0.2s ease-out;
  }
  .figure {
    /* As big as the width allows. The drawing has a blank edge, so it can start a little under the names. */
    height: min(36dvh, (min(100vw, 560px) - 98px) * 1.029);
    min-height: 200px;
    margin-left: -14px;
  }
  .slide.dragging {
    transition: none;
  }
  .muscles {
    position: relative;
    z-index: 1;
    padding-top: 6px;
    font-size: 0.82rem;
    line-height: 1.3;
    color: var(--text-2);
  }
  .muscles h3 {
    margin: 0 0 3px;
    font-size: inherit;
    white-space: nowrap;
  }
  .muscles ul {
    list-style: none;
    margin: 0 0 12px;
    padding: 0;
  }
  .muscles li {
    margin-bottom: 2px;
  }
  .muscles p {
    margin: 0;
  }
  .swatch {
    display: inline-block;
    width: 12px;
    height: 12px;
    border-radius: 3px;
    margin-right: 6px;
    vertical-align: -1px;
  }
  .swatch.primary {
    background: var(--muscle-primary);
  }
  .swatch.secondary {
    background: var(--muscle-secondary);
  }
  .list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
  .find {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px;
    margin-bottom: 8px;
  }
  .find .input {
    padding: 8px 10px;
  }
  .meta {
    font-size: 0.78rem;
    font-weight: 400;
    color: var(--muted);
    white-space: nowrap;
  }
  .sub {
    display: block;
    margin-top: 1px;
  }
  .edit {
    margin-block: -4px; /* so the picked row is no taller than the rest */
    padding: 4px 12px;
    border-radius: 8px;
    background: var(--blue);
    color: #fff;
    font-size: 0.85rem;
  }
  .show-hidden {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 2px 8px;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .none {
    text-align: center;
    margin-top: 24px;
  }
  .start {
    flex: none;
    display: flex;
    gap: 8px;
    padding: 10px 0 calc(12px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--line-2);
  }
  .start .btn {
    padding: 13px 12px;
    font-size: 1.02rem;
    font-weight: 800;
    white-space: nowrap;
  }
  .start .btn-green {
    flex: 1;
  }
  .reading {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: flex;
    flex-direction: column;
    background: var(--bg);
    padding-top: env(safe-area-inset-top);
  }
  .page {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .reading h2 {
    margin: 0 0 8px;
    text-align: center;
    font-size: 1.6rem;
    line-height: 1.15;
    color: var(--green-text);
  }
  .reading .start {
    width: 100%;
    max-width: 560px;
    margin: 0 auto;
    padding-inline: 14px;
  }
  .group-title:first-child {
    margin-top: 4px;
  }
  .list-row {
    padding-block: 10px;
    scroll-margin: 44px 0 8px; /* keeps the group heading above it in view */
  }
  .list-row.on {
    border-color: var(--blue);
    background: var(--info-bg);
  }
</style>
