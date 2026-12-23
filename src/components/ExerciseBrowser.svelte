<script lang="ts">
  // Flip through the exercises and see the muscles each one works, then start one.
  import { onMount, tick } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { fmtDate } from '../lib/format.ts';
  import { lastDoneByExercise } from '../lib/history.ts';
  import { hasMuscles, musclesText } from '../lib/muscles.ts';
  import { organize, SORTS, type ExerciseSort } from '../lib/organize.ts';
  import { prefs, saveSort } from '../lib/prefs.svelte.ts';
  import type { Exercise } from '../lib/types.ts';
  import BodyDiagram from './BodyDiagram.svelte';
  import ScreenHeader from './ScreenHeader.svelte';

  let {
    exercises,
    busy,
    onStart,
  }: {
    exercises: Exercise[];
    /** A workout is in progress, so another can't be started. */
    busy: boolean;
    onStart: (ex: Exercise) => void;
  } = $props();

  let search = $state('');
  /** While typing a search, the figure makes room for the results and the keyboard. */
  let typing = $state(false);
  let last = $state(new Map<number, number>());
  let chosen = $state<number>();
  let listEl = $state<HTMLElement>();
  let searchEl = $state<HTMLInputElement>();

  onMount(async () => {
    last = await lastDoneByExercise();
  });

  const visible = $derived(exercises.filter((ex) => !ex.hidden));
  const sections = $derived(organize(visible, prefs.singleSort, search, last));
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

  async function sortBy(sort: ExerciseSort) {
    direction = 0;
    chosen = current?.id;
    await saveSort('singleSort', sort);
    showCurrent();
  }

  /** Right-hand side of a row: the muscle group when there are no headings, and when it was last done. */
  function detail(ex: Exercise): string {
    const t = last.get(ex.id!);
    const when = t ? fmtDate(t) : prefs.singleSort === 'recent' ? 'not yet' : '';
    return [prefs.singleSort === 'group' ? '' : ex.muscleGroup, when].filter(Boolean).join(' · ');
  }

  // Arrows and swipes slide the old figure out and the new one in. Picking from the list just switches.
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

  // A sideways swipe on the figure changes the exercise.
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

<div class="screen browser">
  <ScreenHeader title="EXERCISES" />

  {#if visible.length === 0}
    <p class="muted">No exercises to show. Add some in Settings, under Exercises.</p>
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

      <div class="figure" role="presentation" ontouchstart={touchStart} ontouchmove={touchMove} ontouchend={touchEnd} ontouchcancel={() => ((from = null), stopDrag())}>
        {#key current}
          <div class="slide" class:dragging style:transform={drag ? `translateX(${drag}px)` : undefined} in:slideIn out:slideOut>
            <BodyDiagram primary={current.primaryMuscles} secondary={current.secondaryMuscles} labels />
          </div>
        {/key}
      </div>

      <div class="muscles">
        {#if hasMuscles(current)}
          {#if current.primaryMuscles?.length}
            <p><span class="swatch primary"></span><strong>Primary:</strong> {musclesText(current.primaryMuscles)}</p>
          {/if}
          {#if current.secondaryMuscles?.length}
            <p><span class="swatch secondary"></span><strong>Secondary:</strong> {musclesText(current.secondaryMuscles)}</p>
          {/if}
        {:else}
          <p class="muted">No muscles chosen yet. Pick them in Settings, under Exercises.</p>
        {/if}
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
      <select class="input" aria-label="Order" value={prefs.singleSort} onchange={(e) => sortBy(e.currentTarget.value as ExerciseSort)}>
        {#each SORTS as s (s.id)}<option value={s.id}>{s.label}</option>{/each}
      </select>
    </div>

    <!-- Keeps the search box focused until a tap lands, so the row doesn't move out from under it. -->
    <div class="list" role="presentation" bind:this={listEl} onmousedown={(e) => typing && e.preventDefault()}>
      {#each sections as sec (sec.name)}
        {#if sec.name}<h3 class="group-title">{sec.name}</h3>{/if}
        {#each sec.list as ex (ex.id)}
          <button class="list-row" class:on={ex === current} aria-current={ex === current ? 'true' : undefined} onclick={() => choose(ex)}>
            <span class="grow">{ex.name}</span>
            <span class="meta">{detail(ex)}</span>
          </button>
        {/each}
      {:else}
        <p class="muted none">No exercises match "{search.trim()}".</p>
      {/each}
    </div>

    {#if current && !typing}
      <div class="start">
        <button class="btn btn-green btn-wide" disabled={busy} onclick={() => onStart(current)}>
          {busy ? 'Workout already in progress' : 'Start this exercise'}
        </button>
      </div>
    {/if}
  {/if}
</div>

<style>
  /* Fills the phone's screen: the figure stays put and only the list scrolls. */
  .browser {
    display: flex;
    flex-direction: column;
    height: calc(100dvh - env(safe-area-inset-top));
    min-height: 520px;
    padding-bottom: 0;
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
  .figure {
    flex: none;
    height: 34dvh;
    min-height: 200px;
    /* Out to the edges of the screen, so figures slide right off it. */
    margin: 6px -14px 4px;
    display: grid;
    overflow: hidden;
    touch-action: pan-y;
  }
  /* The old and new figures share one spot while they slide. */
  .slide {
    grid-area: 1 / 1;
    min-width: 0;
    min-height: 0;
    transition: transform 0.2s ease-out;
  }
  .slide.dragging {
    transition: none;
  }
  /* Room for three lines, so the list doesn't jump between exercises. */
  .muscles {
    flex: none;
    min-height: 66px;
    font-size: 0.92rem;
    line-height: 20px;
    color: var(--text-2);
  }
  .muscles p {
    margin: 0 0 3px;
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
  .none {
    text-align: center;
    margin-top: 24px;
  }
  .start {
    flex: none;
    padding: 10px 0 calc(12px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--line-2);
  }
  .start .btn {
    padding: 13px;
    font-size: 1.1rem;
    font-weight: 800;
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
