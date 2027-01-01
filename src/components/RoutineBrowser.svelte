<script lang="ts">
  // Browse Routines: flip through the routines and see what's in each one, with a picture and the muscles
  // for every exercise. Start it from here, read how to do an exercise, or edit it: the editor opens over this.
  import { onDestroy, onMount, tick } from 'svelte';
  import { drawing } from '../lib/drawing.ts';
  import { db } from '../lib/db.ts';
  import { fmtDate } from '../lib/format.ts';
  import { routineStatuses, type RoutineStatus } from '../lib/history.ts';
  import { hasMuscles } from '../lib/muscles.ts';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import { photosFor } from '../lib/photoSets.ts';
  import { prefs } from '../lib/prefs.svelte.ts';
  import { Swipe } from '../lib/swipe.svelte.ts';
  import type { Exercise, Photo, Routine } from '../lib/types.ts';
  import BodyDiagram from './BodyDiagram.svelte';
  import HowToPage from './HowToPage.svelte';
  import RoutineEditor from './RoutineEditor.svelte';
  import ScreenHeader from './ScreenHeader.svelte';

  let {
    routines,
    exercises,
    busy = false,
    onStart,
    onChanged,
  }: {
    routines: Routine[];
    exercises: Exercise[];
    /** A workout is in progress, so another can't be started. */
    busy?: boolean;
    onStart: (r: Routine) => void;
    onChanged: () => Promise<void>;
  } = $props();

  const exById = $derived(new Map(exercises.map((e) => [e.id!, e])));
  let chosen = $state<number>();
  const index = $derived(Math.max(0, routines.findIndex((r) => r.id === chosen)));
  const current = $derived<Routine | undefined>(routines[index]);
  const listed = (r: Routine) => r.exerciseIds.map((id) => exById.get(id)).filter((ex) => ex !== undefined);
  /** Three exercises show at once, and half of the fourth if any routine has one, as a sign to scroll. */
  const scrolls = $derived(routines.some((r) => listed(r).length > 3));
  const count = (r: Routine) => {
    const n = listed(r).length;
    return `${n} ${n === 1 ? 'exercise' : 'exercises'}`;
  };

  let statuses = $state(new Map<number, RoutineStatus>());
  $effect(() => {
    routineStatuses(routines).then((m) => (statuses = m));
  });
  function lastDone(r: Routine): string {
    const t = statuses.get(r.id!)?.lastDone;
    return t ? fmtDate(t) : '';
  }

  /** The first picture of each exercise, male or female as chosen in Settings. */
  let pictures = $state(new Map<number, string>());
  let gone = false;
  onMount(async () => {
    const all = new Map<number, Photo[]>();
    await db.photos.each((p) => void all.set(p.exerciseId, [...(all.get(p.exerciseId) ?? []), p]));
    const first = (list: Photo[]) => photosFor(list, prefs.bodyType).reduce((a, b) => (b.position < a.position ? b : a));
    if (!gone) pictures = new Map([...all].map(([id, list]) => [id, URL.createObjectURL(first(list).blob)]));
  });
  onDestroy(() => {
    gone = true;
    pictures.forEach((url) => URL.revokeObjectURL(url));
  });

  // ---------- Moving between routines ----------

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let listEl = $state<HTMLElement>();

  async function choose(r: Routine) {
    chosen = r.id;
    await tick();
    listEl?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', behavior: swipe.direction && !calm.matches ? 'smooth' : 'auto' });
  }
  const swipe = new Swipe((delta) => {
    const to = (index + delta + routines.length) % routines.length;
    if (to === index) return;
    swipe.direction = delta;
    choose(routines[to]);
  });
  function arrow(delta: 1 | -1) {
    swipe.slide(delta);
    choose(routines[(index + delta + routines.length) % routines.length]);
  }
  function tapRow(r: Routine, i: number) {
    swipe.slide(Math.sign(i - index));
    choose(r);
  }

  // ---------- How to do an exercise ----------

  /** Which exercise of the routine is open. */
  let reading = $state<number | null>(null);
  function read(i: number) {
    reading = i;
    openLayer(() => (reading = null));
  }

  // ---------- The editor ----------

  let editing = $state<Routine | 'new' | null>(null);
  const editingId = $derived(editing && editing !== 'new' ? editing.id : null);

  function open(item: Routine | 'new') {
    editing = item;
    window.scrollTo({ top: 0 });
    openLayer(() => {
      editing = null;
      window.scrollTo({ top: 0 });
    });
  }

  async function closeEditor(changed: boolean) {
    if (changed) {
      const before = new Set(routines.map((r) => r.id));
      const at = index;
      await onChanged();
      swipe.slide(0);
      // Show a routine that was just added, or the next one after a deleted one.
      const added = editing === 'new' ? routines.find((r) => !before.has(r.id)) : undefined;
      chosen = added?.id ?? routines.find((r) => r.id === chosen)?.id ?? routines[Math.min(at, routines.length - 1)]?.id;
    }
    await goBack();
    await tick();
    listEl?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }
</script>

{#snippet newButton()}
  <button class="btn btn-primary small" aria-label="New routine" onclick={() => open('new')}>+ New</button>
{/snippet}

{#if editing}
  <RoutineEditor
    routine={editing === 'new' ? null : editing}
    {exercises}
    otherNames={routines.filter((r) => r.id !== editingId).map((r) => r.name)}
    templates={routines}
    onClose={closeEditor}
  />
{/if}

<!-- Stays open behind the editor, so it's just as it was afterwards. -->
<div class="screen browser" class:away={editing}>
  <ScreenHeader title="ROUTINES" action={newButton} />

  {#if current}
    <div class="switcher">
      <button class="btn arrow" aria-label="Previous routine" disabled={routines.length < 2} onclick={() => arrow(-1)}>‹</button>
      <div class="now" aria-live="polite">
        <h2>{current.name}</h2>
        <span class="muted">{index + 1} of {routines.length} · {count(current)}</span>
      </div>
      <button class="btn arrow" aria-label="Next routine" disabled={routines.length < 2} onclick={() => arrow(1)}>›</button>
    </div>

    <div
      class="stage"
      class:scrolls
      role="presentation"
      ontouchstart={swipe.start}
      ontouchmove={swipe.move}
      ontouchend={swipe.end}
      ontouchcancel={swipe.cancel}
    >
      {#key current.id}
        <div class="slide" class:dragging={swipe.dragging} style:transform={swipe.style} in:swipe.into out:swipe.out>
          {#if listed(current).length}
            <ol class="tiles">
              {#each listed(current) as ex, i (i)}
                {@const picture = pictures.get(ex.id!)}
                <li>
                <button class="tile" class:hidden={ex.hidden} aria-label="View details for {ex.name}" onclick={() => read(i)}>
                  <div class="words">
                    <div class="num">{i + 1} of {listed(current).length}{#if ex.hidden}{' '}<span class="badge">hidden</span>{/if}</div>
                    <div class="name">{ex.name}</div>
                    {#if ex.muscleGroup}<div class="group">{ex.muscleGroup}</div>{/if}
                    <div class="how" aria-hidden="true">View Details ›</div>
                  </div>
                  <div class="figure">
                    {#if hasMuscles(ex)}<BodyDiagram primary={ex.primaryMuscles} secondary={ex.secondaryMuscles} />{/if}
                  </div>
                  <div class="picture">
                    {#if picture}<img use:drawing src={picture} alt="" />{:else if !hasMuscles(ex)}<span class="muted nothing">No picture yet</span>{/if}
                  </div>
                </button>
                </li>
              {/each}
            </ol>
          {:else}
            <p class="muted none">No exercises yet. Tap "Edit Routine" to add some.</p>
          {/if}
        </div>
      {/key}
    </div>

    <div class="list" bind:this={listEl}>
      {#each routines as r, i (r.id)}
        <button class="list-row" class:on={r === current} aria-current={r === current ? 'true' : undefined} onclick={() => tapRow(r, i)}>
          <span class="grow">{r.name}</span>
          <span class="meta">{lastDone(r)}</span>
        </button>
      {/each}
    </div>

    <div class="start">
      <button class="btn btn-primary" onclick={() => open(current)}>Edit Routine</button>
      <button class="btn btn-green" disabled={busy || !listed(current).length} onclick={() => onStart(current)}>{busy ? 'Workout in progress' : 'Start Routine'}</button>
    </div>
  {:else}
    <p class="muted none">No routines yet. Tap "+ New" to make one.</p>
  {/if}
</div>

{#if reading !== null && current}
  <HowToPage exercises={listed(current)} first={reading} backLabel="Routine" />
{/if}

<style>
  /* Fills the phone's screen: the exercises on top, and the list of routines below. */
  .browser {
    display: flex;
    flex-direction: column;
    height: calc(100dvh - env(safe-area-inset-top));
    min-height: 400px;
    padding-block: 4px 0;
  }
  .browser > :global(.screen-header) {
    margin: 2px 0 8px;
    padding-bottom: 6px;
  }
  .away {
    display: none;
  }
  .small {
    padding: 8px 12px;
    white-space: nowrap;
  }
  .switcher {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 6px;
  }
  .arrow {
    flex: none;
    width: 48px;
    height: 44px;
    padding: 0;
    font-size: 1.7rem;
    line-height: 1;
  }
  .now {
    flex: 1;
    min-width: 0;
    text-align: center;
  }
  .now h2 {
    margin: 0;
    overflow: hidden;
    font-size: 1.3rem;
    line-height: 1.15;
    color: var(--green-text);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .now span {
    font-size: 0.8rem;
  }
  /* A few rows of exercises, or more if the list of routines leaves room. Out to both edges of the screen,
     so what slides goes right off it. */
  .stage {
    --stage: calc(clamp(92px, 14.5dvh, 130px) * 3.5 + 18px);
    --tile: max(100px, (var(--stage) - 18px) / 3.5);
    flex: 1 1 auto; /* the list gives way to it first, except on very small phones */
    min-height: 0;
    height: calc(var(--tile) * 3 + 12px);
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    margin-inline: -14px;
    overflow: hidden;
  }
  .stage.scrolls {
    height: var(--stage);
  }
  .slide {
    grid-area: 1 / 1;
    min-width: 0;
    padding-inline: 14px;
    overflow-y: auto;
    touch-action: pan-y;
    transition: transform 0.2s ease-out;
  }
  .slide.dragging {
    transition: none;
  }
  .tiles {
    display: grid;
    grid-auto-rows: var(--tile);
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .tiles li {
    min-width: 0;
    min-height: 0;
  }
  /* The words, then the muscles, then the picture, in columns that line up from one exercise to the next. */
  .tile {
    display: grid;
    grid-template-columns: minmax(0, 1fr) min(var(--tile) * 0.9, 28.5%) 38.6%;
    grid-template-rows: minmax(0, 1fr);
    gap: 4px;
    width: 100%;
    height: 100%;
    padding: 3px 4px 3px 8px;
    background: var(--picture-bg);
    border: 1px solid var(--line);
    border-radius: 10px;
    text-align: left;
  }
  .tile:active {
    background: var(--panel-2);
  }
  .words {
    align-self: center;
    display: grid;
    gap: 3px;
    /* Bigger where there's room beside the pictures. */
    font-size: clamp(0.8rem, 3.9vw, 0.9rem);
    font-weight: 700;
    line-height: 1.15;
  }
  .name {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
  }
  .group {
    font-weight: 600;
    color: var(--muted);
  }
  .how {
    font-size: 0.9em;
    font-weight: 600;
    white-space: nowrap;
    color: var(--blue);
  }
  .tile.hidden :is(.figure, .picture) {
    opacity: 0.4;
  }
  .num {
    color: var(--cyan);
  }
  .figure,
  .picture {
    position: relative;
    min-width: 0;
  }
  .picture img {
    position: absolute;
    inset: 0;
    max-width: 100%;
    max-height: 100%;
    margin: auto;
    border-radius: 5px;
  }
  .nothing {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    font-size: 0.78rem;
    font-weight: 400;
    text-align: center;
  }
  .list {
    position: relative;
    flex: 0 1000 auto;
    min-height: 100px;
    margin-top: 6px;
    padding-top: 6px;
    overflow-y: auto;
    border-top: 1px solid var(--line-2);
  }
  /* Compact, to leave the room to the exercises. */
  .list-row {
    margin-bottom: 4px;
    padding: 6px 12px;
    font-size: 0.9rem;
    scroll-margin: 6px;
  }
  .start {
    flex: none;
    display: flex;
    gap: 8px;
    padding: 8px 0 calc(10px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--line-2);
  }
  .start .btn {
    padding: 11px 12px;
    font-size: 1.02rem;
    font-weight: 800;
    white-space: nowrap;
  }
  .start .btn-green {
    flex: 1;
  }
  .list-row.on {
    border-color: var(--blue);
    background: var(--info-bg);
  }
  .meta {
    font-size: 0.78rem;
    font-weight: 400;
    color: var(--muted);
    white-space: nowrap;
  }
  .none {
    margin-top: 24px;
    text-align: center;
  }
</style>
