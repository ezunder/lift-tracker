<script lang="ts">
  // Browse Routines: flip through the routines and see what's in each one, with a picture and the muscles
  // for every exercise. The editor opens over it.
  import { onDestroy, onMount, tick } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { db } from '../lib/db.ts';
  import { fmtDate } from '../lib/format.ts';
  import { routineStatuses, type RoutineStatus } from '../lib/history.ts';
  import { hasMuscles } from '../lib/muscles.ts';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import type { Exercise, Routine } from '../lib/types.ts';
  import BodyDiagram from './BodyDiagram.svelte';
  import RoutineEditor from './RoutineEditor.svelte';
  import ScreenHeader from './ScreenHeader.svelte';

  let { routines, exercises, onChanged }: { routines: Routine[]; exercises: Exercise[]; onChanged: () => Promise<void> } = $props();

  const exById = $derived(new Map(exercises.map((e) => [e.id!, e])));
  let chosen = $state<number>();
  const index = $derived(Math.max(0, routines.findIndex((r) => r.id === chosen)));
  const current = $derived<Routine | undefined>(routines[index]);
  const listed = (r: Routine) => r.exerciseIds.map((id) => exById.get(id)).filter((ex) => ex !== undefined);
  /** Room for the longest routine, so the list below stays in one place from routine to routine. */
  const rows = $derived(Math.max(1, ...routines.map((r) => Math.ceil(listed(r).length / 2))));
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

  /** The first picture of each exercise. */
  let pictures = $state(new Map<number, string>());
  let gone = false;
  onMount(async () => {
    const first = new Map<number, { position: number; blob: Blob }>();
    await db.photos.each((p) => {
      const had = first.get(p.exerciseId);
      if (!had || p.position < had.position) first.set(p.exerciseId, p);
    });
    if (!gone) pictures = new Map([...first].map(([id, p]) => [id, URL.createObjectURL(p.blob)]));
  });
  onDestroy(() => {
    gone = true;
    pictures.forEach((url) => URL.revokeObjectURL(url));
  });

  // ---------- Moving between routines ----------

  const SLIDE_MS = 240;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let listEl = $state<HTMLElement>();
  /** 1: the next routine comes in from the right. -1: the previous one, from the left. 0: no slide. */
  let direction = 0;
  /** How far a finger has dragged the exercises sideways, and where it let go. */
  let drag = $state(0);
  let dragging = $state(false);
  let released = 0;
  let from: { x: number; y: number } | null = null;

  async function choose(r: Routine, slide: number) {
    direction = slide;
    chosen = r.id;
    await tick();
    listEl?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', behavior: slide && !calm.matches ? 'smooth' : 'auto' });
  }
  function step(delta: 1 | -1) {
    const to = (index + delta + routines.length) % routines.length;
    if (to !== index) choose(routines[to], delta);
  }
  function tapRow(r: Routine, i: number) {
    released = 0;
    choose(r, Math.sign(i - index));
  }

  const duration = () => (direction && !calm.matches ? SLIDE_MS : 0);
  function slideIn(_: Element) {
    const start = direction * 100;
    return { duration: duration(), easing: cubicOut, css: (_t: number, u: number) => `transform: translateX(${start * u}%)` };
  }
  function slideOut(_: Element) {
    const to = -direction * 100;
    const start = released;
    return { duration: duration(), easing: cubicOut, css: (t: number, u: number) => `transform: translateX(calc(${start * t}px + ${to * u}%))` };
  }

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
  function touchCancel() {
    from = null;
    stopDrag();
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
      direction = 0;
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
    <div class="now">
      <div class="grow" aria-live="polite">
        <h2>{current.name}</h2>
        <span class="muted">{count(current)}</span>
      </div>
      <button class="btn btn-primary small" aria-label="Edit {current.name}" onclick={() => open(current)}>Edit</button>
    </div>

    <div
      class="stage"
      style:--rows={rows}
      role="presentation"
      ontouchstart={touchStart}
      ontouchmove={touchMove}
      ontouchend={touchEnd}
      ontouchcancel={touchCancel}
    >
      {#key current.id}
        <div class="slide" class:dragging style:transform={drag ? `translateX(${drag}px)` : undefined} in:slideIn out:slideOut>
          {#if listed(current).length}
            <ol class="tiles">
              {#each listed(current) as ex, i (i)}
                {@const picture = pictures.get(ex.id!)}
                <li class="tile" class:hidden={ex.hidden}>
                  <div class="name"><span class="num">{i + 1}</span> {ex.name}{#if ex.hidden}{' '}<span class="badge">hidden</span>{/if}</div>
                  <div class="images">
                    {#if hasMuscles(ex)}
                      <div class="figure"><BodyDiagram primary={ex.primaryMuscles} secondary={ex.secondaryMuscles} /></div>
                    {/if}
                    {#if picture}<div class="picture"><img src={picture} alt="" /></div>{/if}
                    {#if !picture && !hasMuscles(ex)}<span class="muted nothing">No picture yet</span>{/if}
                  </div>
                </li>
              {/each}
            </ol>
          {:else}
            <p class="muted none">No exercises yet. Tap Edit to add some.</p>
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
  {:else}
    <p class="muted none">No routines yet. Tap "+ New" to make one.</p>
  {/if}
</div>

<style>
  /* Fills the phone's screen: the exercises on top, and the list of routines below. */
  .browser {
    display: flex;
    flex-direction: column;
    height: calc(100dvh - env(safe-area-inset-top));
    min-height: 520px;
    padding-bottom: 0;
  }
  .away {
    display: none;
  }
  .small {
    padding: 8px 12px;
    white-space: nowrap;
  }
  .now {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 8px;
  }
  .grow {
    flex: 1;
    min-width: 0;
  }
  .now h2 {
    margin: 0;
    overflow: hidden;
    font-size: 1.3rem;
    line-height: 1.2;
    color: var(--green-text);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .now span {
    font-size: 0.8rem;
  }
  /* Out to both edges of the screen, so what slides goes right off it. The list gives way to it first. */
  .stage {
    flex: 1 1 calc(var(--rows) * 94px);
    min-height: 0;
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    margin-inline: -14px;
    overflow: hidden;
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
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: minmax(88px, 230px);
    gap: 6px;
    height: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .tile {
    container-type: size;
    display: flex;
    flex-direction: column;
    padding: 5px 6px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 10px;
  }
  .tile.hidden .images {
    opacity: 0.4;
  }
  .name {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    flex: none;
    margin-bottom: 3px;
    overflow: hidden;
    font-size: 0.8rem;
    font-weight: 700;
    line-height: 1.15;
  }
  .num {
    color: var(--cyan);
  }
  .images {
    flex: 1;
    min-height: 0;
    display: flex;
    gap: 5px;
  }
  .figure,
  .picture {
    position: relative;
    flex: 1;
    min-width: 0;
    min-height: 0;
  }
  .picture {
    flex-grow: 1.5; /* most pictures are wide */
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
    margin: auto;
    font-size: 0.78rem;
  }
  /* With only a few exercises there's room for the picture under the figure, and both can be bigger. */
  @container (min-height: 165px) {
    .images {
      flex-direction: column;
    }
    .picture {
      flex-grow: 1;
    }
  }
  .list {
    position: relative;
    flex: 0 1000 auto;
    min-height: 124px;
    max-height: 32dvh;
    margin-top: 10px;
    padding-top: 10px;
    padding-bottom: calc(8px + env(safe-area-inset-bottom));
    overflow-y: auto;
    border-top: 1px solid var(--line-2);
  }
  .list-row {
    padding-block: 10px;
    scroll-margin: 10px;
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
