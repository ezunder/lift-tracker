<script lang="ts">
  // Flip through the exercises and see the muscles each one works, read how to do one, start it or edit it.
  import { onMount, tick } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { fmtDate } from '../lib/format.ts';
  import { lastDoneByExercise } from '../lib/history.ts';
  import { hasMuscles, muscleLabel } from '../lib/muscles.ts';
  import { organize, SORTS, type ExerciseSort } from '../lib/organize.ts';
  import { prefs, saveSort, countSwipeVisit } from '../lib/prefs.svelte.ts';
  import type { Exercise } from '../lib/types.ts';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import BodyDiagram from './BodyDiagram.svelte';
  import Dropdown from './Dropdown.svelte';
  import ExerciseGuide from './ExerciseGuide.svelte';
  import ScreenHeader from './ScreenHeader.svelte';

  let {
    exercises,
    busy = false,
    onStart,
    onEdit,
    onNew,
    search = $bindable(''),
    chosen = $bindable(),
    showHidden = $bindable(false),
  }: {
    exercises: Exercise[];
    /** A workout is in progress, so another can't be started. */
    busy?: boolean;
    onStart: (ex: Exercise) => void;
    onEdit: (ex: Exercise) => void;
    onNew: () => void;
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

  const sort = $derived(prefs.singleSort);
  const hiddenCount = $derived(exercises.filter((ex) => ex.hidden).length);
  const visible = $derived(exercises.filter((ex) => showHidden || !ex.hidden));
  const sections = $derived(organize(visible, sort, search, last));
  const order = $derived(sections.flatMap((s) => s.list));
  /** The chosen exercise, or the first one listed when nothing is chosen or a search leaves it out. */
  const index = $derived(Math.max(0, order.findIndex((ex) => ex.id === chosen)));
  const current = $derived(order[index]);

  async function showCurrent() {
    stopList();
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
  function step(delta: 1 | -1) {
    const to = (index + delta + order.length) % order.length;
    if (to === index) return;
    const move = planListMove(to, delta);
    direction = delta;
    chosen = order[to].id;
    move();
  }

  function tapRow(ex: Exercise) {
    released = 0;
    // Further down the list slides forward, further up slides back. A search result just appears.
    choose(ex, typing ? 0 : Math.sign(order.indexOf(ex) - index));
  }

  async function sortBy(to: ExerciseSort) {
    direction = 0;
    chosen = current?.id;
    await saveSort('singleSort', to);
    showCurrent();
  }

  /** The small print of a row: the muscle group when there are no headings, and when it was last done. */
  function detail(ex: Exercise): string {
    const t = last.get(ex.id!);
    const when = t ? fmtDate(t) : sort === 'recent' ? 'not yet' : '';
    return [sort === 'group' ? '' : ex.muscleGroup, when].filter(Boolean).join(' · ');
  }

  /** The exercise whose "How to do it" page is open, over the list. */
  let readingId = $state<number | null>(null);
  const reading = $derived(exercises.find((ex) => ex.id === readingId));
  /** Shows the hint about swiping, until the first swipe of each visit and for good after three visits with one. */
  let swipeHint = $state(false);
  function read(ex: Exercise) {
    swipeHint = touchScreen && prefs.swipeVisits < 3;
    readingId = ex.id!;
    openLayer(() => (readingId = null));
  }
  let pageEl = $state<HTMLElement>();
  /** To the next or previous exercise in the list, in its current order. The list follows, for going back to it. */
  function readStep(delta: 1 | -1) {
    const to = (index + delta + order.length) % order.length;
    if (to === index) return;
    showPage(order[to], delta);
  }
  function showPage(ex: Exercise, delta: 1 | -1) {
    readDirection = delta;
    readTop = pageEl?.scrollTop ?? 0;
    readingId = ex.id!;
    choose(ex);
    pageEl?.scrollTo(0, 0);
  }

  // The name on that page opens a list of all the exercises, to jump to another one.
  let picking = $state(false);
  /** Separate from the search on the main list, so swiping isn't left going through a few results. */
  let pickSearch = $state('');
  let pickEl = $state<HTMLElement>();
  const pickSections = $derived(picking ? organize(visible, sort, pickSearch, last) : []);
  async function openPicker() {
    pickSearch = '';
    picking = true;
    openLayer(() => (picking = false));
    await tick();
    pickEl?.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
  }
  async function pick(ex: Exercise) {
    await goBack();
    if (ex.id === readingId) return;
    if (!order.includes(ex)) search = '';
    released = 0;
    showPage(ex, order.indexOf(ex) < index ? -1 : 1);
  }

  /** After the editor closes: shows a new exercise, or goes back to the list if the open one was deleted or hidden. */
  export async function edited(addedId?: number) {
    if (addedId != null) {
      search = '';
      chosen = addedId;
      if (picking) await goBack();
      if (readingId != null) {
        readingId = addedId;
        pageEl?.scrollTo(0, 0);
      }
    } else if (readingId != null && !visible.some((ex) => ex.id === readingId)) {
      await goBack();
    }
    showCurrent();
  }
  /** Which way the page slides, like direction below. */
  let readDirection: 1 | -1 = 1;
  /** How far down the old page was, so it stays at that height while it slides away. */
  let readTop = 0;
  const readDuration = () => (calm.matches ? 0 : SLIDE_MS);
  function pageIn(_: Element) {
    const from = readDirection * 100;
    return { duration: readDuration(), easing: cubicOut, css: (_t: number, u: number) => `transform: translateX(${from * u}%)` };
  }
  function pageOut(_: Element) {
    const to = -readDirection * 100;
    const start = released;
    const top = readTop;
    return { duration: readDuration(), easing: cubicOut, css: (t: number, u: number) => `transform: translate(calc(${start * t}px + ${to * u}%), ${-top}px)` };
  }
  /** Zoomed in with two fingers: moving sideways looks around the page, so it doesn't swipe. */
  let zoomed = $state(false);
  $effect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const check = () => (zoomed = view.scale > 1.01);
    check();
    view.addEventListener('resize', check);
    return () => view.removeEventListener('resize', check);
  });
  async function startRead(ex: Exercise) {
    await goBack();
    onStart(ex);
  }

  // Arrows, swipes and taps on the list slide the old figure out and the new one in.
  const SLIDE_MS = 240;
  /** 1: the next figure comes in from the right. -1: the previous one, from the left. 0: no slide. */
  let direction = 0;
  /** How far a finger has dragged the figure sideways. */
  let drag = $state(0);
  let dragging = $state(false);
  const touchScreen = matchMedia('(any-pointer: coarse)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = () => (direction && !calm.matches ? SLIDE_MS : 0);

  function slideIn(_: Element) {
    const from = direction * 100;
    return { duration: duration(), easing: cubicOut, css: (_t: number, u: number) => `transform: translateX(${from * u}%)` };
  }
  function slideOut(_: Element) {
    const to = -direction * 100;
    const start = released;
    return { duration: duration(), easing: cubicOut, css: (t: number, u: number) => `transform: translateX(calc(${start * t}px + ${to * u}%))` };
  }

  // The other way round: arrows and swipes on the figure move the list to the new exercise.
  /** The highlight while it glides from one row to the next. */
  let glide = $state<{ y: number; h: number } | null>(null);
  let frame = 0;
  /** The old view of the list, sliding away. */
  let leaving: HTMLElement | null = null;

  /** Ends any movement at once. */
  function stopList() {
    cancelAnimationFrame(frame);
    glide = null;
    leaving?.remove();
    leaving = null;
    listEl?.getAnimations().forEach((a) => a.cancel());
  }
  $effect(() => stopList);

  /**
   * Measures the list before the exercise changes. Returns what to do just after. The list scrolls to put
   * the new row in the middle, and the highlight glides to it. A move too far for that, or going round
   * from one end to the other, slides the whole list instead, up or down to match the figure.
   */
  function planListMove(to: number, delta: 1 | -1): () => void {
    const list = listEl;
    const rows = list?.querySelectorAll<HTMLElement>('.list-row');
    if (!list || !rows?.[to] || calm.matches) return showCurrent;
    const row = { y: rows[to].offsetTop, h: rows[to].offsetHeight };
    const start = glide ?? { y: rows[index].offsetTop, h: rows[index].offsetHeight };
    stopList();
    const top = list.scrollTop;
    const goal = Math.max(0, Math.min(row.y + row.h / 2 - list.clientHeight / 2, list.scrollHeight - list.clientHeight));
    const around = Math.sign(to - index) !== delta;

    if (around || Math.abs(goal - top) > list.clientHeight) {
      const way = around ? delta : Math.sign(goal - top);
      const old = list.cloneNode(true) as HTMLElement;
      old.inert = true;
      old.classList.add('leaving');
      list.after(old);
      old.scrollTop = top;
      leaving = old;
      return async () => {
        await tick();
        if (leaving !== old) return;
        list.scrollTop = goal;
        const timing = { duration: SLIDE_MS, easing: 'cubic-bezier(0.215, 0.61, 0.355, 1)', fill: 'both' } as const;
        old.animate({ transform: ['none', `translateY(${-way * 100}%)`] }, timing);
        const arrive = list.animate({ transform: [`translateY(${way * 100}%)`, 'none'] }, timing);
        arrive.onfinish = stopList;
      };
    }

    return () => {
      glide = start;
      const began = performance.now();
      const next = (now: number) => {
        const t = cubicOut(Math.max(0, Math.min(1, (now - began) / SLIDE_MS)));
        list.scrollTop = top + (goal - top) * t;
        glide = t < 1 ? { y: start.y + (row.y - start.y) * t, h: start.h + (row.h - start.h) * t } : null;
        if (glide) frame = requestAnimationFrame(next);
      };
      frame = requestAnimationFrame(next);
    };
  }

  // A sideways swipe on the figure, the names or the "How to do it" page changes the exercise.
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
      if (reading && swipeHint) {
        swipeHint = false;
        countSwipeVisit();
      }
      (reading ? readStep : step)(dx < 0 ? 1 : -1);
    }
  }
  function stopDrag() {
    dragging = false;
    drag = 0;
  }
  function touchCancel() {
    from = null;
    stopDrag();
  }
  function arrow(delta: 1 | -1) {
    released = 0;
    (reading ? readStep : step)(delta);
  }
  /** For a computer's keyboard: the page itself has no arrows. */
  function onKey(e: KeyboardEvent) {
    if (!reading || picking || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') arrow(-1);
    else if (e.key === 'ArrowRight') arrow(1);
  }
</script>

<svelte:window onkeydown={onKey} />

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

{#snippet editButton()}
  <button class="btn btn-primary new" onclick={() => reading && onEdit(reading)}>Edit</button>
{/snippet}

<div class="screen browser">
  <ScreenHeader title="EXERCISES" action={newButton} />

  {#if exercises.length === 0}
    <p class="muted">No exercises yet. Tap "+ New" to add one.</p>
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

      <div class="body-row" role="presentation" ontouchstart={touchStart} ontouchmove={touchMove} ontouchend={touchEnd} ontouchcancel={touchCancel}>
        {#key current.id}
          <div class="slide" class:dragging style:transform={drag ? `translateX(${drag}px)` : undefined} in:slideIn out:slideOut>
            <div class="muscles">
              {#if hasMuscles(current)}
                {@render muscleList('primary', 'Primary:', current.primaryMuscles)}
                {@render muscleList('secondary', 'Secondary:', current.secondaryMuscles)}
              {:else}
                <p class="muted">No muscles chosen yet. Tap Edit to pick them.</p>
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
      <Dropdown label="Order" value={sort} options={SORTS} onPick={sortBy} />
    </div>
    {#if hiddenCount > 0}
      <label class="show-hidden"><input type="checkbox" bind:checked={showHidden} /> Show {hiddenCount} hidden</label>
    {/if}

    <!-- Keeps the search box focused until a tap lands, so the row doesn't move out from under it. -->
    <div class="list-box">
    <div class="list" class:gliding={glide} role="presentation" bind:this={listEl} onmousedown={(e) => typing && e.preventDefault()} ontouchstart={stopList} onwheel={stopList}>
      {#each sections as sec (sec.name)}
        {#if sec.name}<h3 class="group-title">{sec.name}</h3>{/if}
        {#each sec.list as ex (ex.id)}
          <div class="list-row" class:on={ex === current}>
            <button class="pick" aria-current={ex === current ? 'true' : undefined} onclick={() => tapRow(ex)}>
              <span class="grow">{ex.name}</span>
              {#if ex.hidden}<span class="badge">hidden</span>{/if}
              <span class="meta">{detail(ex)}</span>
            </button>
            {#if ex === current && !typing}<button class="edit" aria-label="Edit {ex.name}" onclick={() => onEdit(ex)}>Edit</button>{/if}
          </div>
        {/each}
      {:else}
        <p class="muted none">{search.trim() ? `No exercises match "${search.trim()}".` : 'All your exercises are hidden.'}</p>
      {/each}
      {#if glide}<div class="glider" style:transform="translateY({glide.y}px)" style:height="{glide.h}px"></div>{/if}
    </div>
    </div>

    {#if current && !typing}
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
    <div
      class="page"
      class:zoomed
      role="presentation"
      bind:this={pageEl}
      ontouchstart={(e) => !zoomed && touchStart(e)}
      ontouchmove={touchMove}
      ontouchend={touchEnd}
      ontouchcancel={touchCancel}
    >
      <div class="screen">
        <ScreenHeader title="HOW TO DO IT" backLabel="Back" action={editButton} />
        <p class="sr-only" aria-live="polite">{ex.name}</p>
        <div class="sheets">
          {#key ex.id}
            <div class="sheet" class:dragging style:transform={drag ? `translateX(${drag}px)` : undefined} in:pageIn out:pageOut>
              <h2><button class="name" aria-haspopup="dialog" onclick={openPicker}>{ex.name} <svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5 6 6l4.5-4.5" /></svg></button></h2>
              {#if swipeHint && order.length > 1}<p class="swipe-hint">‹ Swipe for more exercises ›</p>{/if}
              <!-- Starts fresh after an edit, to show new pictures. -->
              {#key ex}<ExerciseGuide exercise={ex} />{/key}
            </div>
          {/key}
        </div>
      </div>
    </div>
    <div class="start">{@render startButton(() => startRead(ex))}</div>

    {#if picking}
      <button class="scrim" aria-label="Close the list" tabindex="-1" onclick={goBack}></button>
      <div class="picker" role="dialog" aria-modal="true" aria-label="Choose an exercise">
        <div class="picker-head">
          <h2>Choose an exercise</h2>
          {@render newButton()}
          <button class="btn close" aria-label="Close" onclick={goBack}>✕</button>
        </div>
        <div class="find">
          <input
            class="input"
            type="search"
            placeholder="Search"
            aria-label="Search exercises"
            enterkeyhint="done"
            bind:value={pickSearch}
            onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
          <Dropdown label="Order" value={sort} options={SORTS} onPick={sortBy} />
        </div>
        <div class="picker-list" bind:this={pickEl}>
          {#each pickSections as sec (sec.name)}
            {#if sec.name}<h3 class="group-title">{sec.name}</h3>{/if}
            {#each sec.list as e (e.id)}
              <button class="list-row" class:on={e.id === readingId} aria-current={e.id === readingId ? 'true' : undefined} onclick={() => pick(e)}>
                <span class="grow">{e.name}</span>
                {#if e.hidden}<span class="badge">hidden</span>{/if}
                <span class="meta">{detail(e)}</span>
              </button>
            {/each}
          {:else}
            <p class="muted none">No exercises match "{pickSearch.trim()}".</p>
          {/each}
        </div>
      </div>
    {/if}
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
  .list-box {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .list {
    position: relative;
    height: 100%;
    overflow-y: auto;
  }
  .list:global(.leaving) {
    position: absolute;
    inset: 0;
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
  /* The whole row responds to a tap, apart from Edit. */
  .pick {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    background: none;
    border: none;
    font: inherit;
    text-align: left;
  }
  .edit {
    position: relative;
    margin: -4px 10px -4px -4px; /* so the picked row is no taller than the rest */
    padding: 4px 12px;
    border: none;
    border-radius: 8px;
    font-weight: 600;
    background: var(--blue);
    color: #fff;
    font-size: 0.85rem;
  }
  /* Responds to taps a little outside the button too. */
  .edit::after {
    content: '';
    position: absolute;
    inset: -8px -10px -8px -4px;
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
    touch-action: pan-y pinch-zoom;
  }
  .page.zoomed {
    touch-action: auto;
  }
  /* Out to both edges of the screen. The old and new page share one spot while they slide. */
  .sheets {
    display: grid;
    margin-inline: -14px;
    overflow: clip;
  }
  .sheet {
    grid-area: 1 / 1;
    min-width: 0;
    padding-inline: 14px;
    transition: transform 0.2s ease-out;
  }
  .sheet.dragging {
    transition: none;
  }
  .reading h2 {
    margin: 0 0 8px;
    text-align: center;
    font-size: 1.6rem;
    line-height: 1.15;
    color: var(--green-text);
  }
  .name {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    max-width: 100%;
    padding: 5px 14px;
    background: var(--panel);
    border: 1px solid var(--line-2);
    border-radius: 10px;
    color: inherit;
    font: inherit;
  }
  .name:active {
    background: var(--panel-2);
  }
  .name svg {
    flex: none;
    width: 12px;
    fill: none;
    stroke: var(--muted);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .swipe-hint {
    margin: 0 0 8px;
    text-align: center;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .scrim {
    position: absolute;
    inset: 0;
    z-index: 1;
    border: none;
    background: rgba(0, 0, 0, 0.6);
  }
  .picker {
    position: absolute;
    inset: calc(56px + env(safe-area-inset-top)) 0 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 560px;
    margin: 0 auto;
    padding: 14px 14px 0;
    background: var(--bg);
    border-top: 1px solid var(--line-2);
    border-radius: 18px 18px 0 0;
    animation: rise 0.2s ease-out;
  }
  .picker-head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
  }
  .picker-head h2 {
    flex: 1;
    margin: 0;
    text-align: left;
    font-size: 1.2rem;
    color: var(--text);
  }
  .close {
    padding: 8px 13px;
  }
  .picker-list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-bottom: calc(14px + env(safe-area-inset-bottom));
  }
  @keyframes rise {
    from {
      transform: translateY(40%);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .picker {
      animation: none;
    }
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
  div.list-row {
    gap: 0;
    padding: 0;
  }
  .list-row.on {
    border-color: var(--blue);
    background: var(--info-bg);
  }
  /* While the highlight glides, it stands in for the picked row's own. See-through, so names show under it. */
  .gliding .list-row.on {
    border-color: var(--line);
    background: var(--panel);
  }
  .glider {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 1;
    border: 1px solid var(--blue);
    border-radius: 10px;
    background: color-mix(in srgb, var(--blue) 14%, transparent);
    pointer-events: none;
  }
</style>
