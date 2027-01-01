<script lang="ts">
  import ScreenHeader from './ScreenHeader.svelte';
  import { drawing } from '../lib/drawing.ts';
  import { ask, askDiscard } from '../lib/dialog.svelte.ts';
  import { onMount as onMountGuard } from 'svelte';
  import { setLeaveGuard } from '../lib/nav.svelte.ts';
  import { onMount } from 'svelte';
  import { countHistory, deleteExercise, getPhotos, saveExercise, setHidden } from '../lib/edit.ts';
  import { parseReps } from '../lib/format.ts';
  import { shrinkImage } from '../lib/images.ts';
  import { linksText, parseLinks } from '../lib/links.ts';
  import type { Exercise, Measure } from '../lib/types.ts';
  import type { BodyType } from '../lib/bodyShapes.ts';
  import BodyDiagram from './BodyDiagram.svelte';
  import { MUSCLES, suggestMuscles } from '../lib/muscles.ts';

  let {
    exercise,
    groups,
    otherNames,
    onClose,
  }: { exercise: Exercise | null; groups: string[]; otherNames: string[]; onClose: (changed: boolean) => void } = $props();

  interface PhotoView {
    id?: number;
    blob: Blob;
    url: string;
    set?: BodyType;
  }

  const start = (() => {
    const e = exercise;
    return {
      name: e?.name ?? '',
      muscleGroup: e?.muscleGroup ?? '',
      measure: (e?.measure ?? 'reps') as Measure,
      usesWeight: e?.usesWeight ?? true,
      primary: [...(e?.primaryMuscles ?? [])],
      secondary: [...(e?.secondaryMuscles ?? [])],
      reps: (e?.defaultReps ?? [12, 12, 12]).join(', '),
      notes: e?.notes ?? '',
      instructions: e?.instructions ?? '',
      tips: e?.tips ?? '',
      url: e?.url ?? '',
      furtherReading: e?.furtherReading ?? '',
      youtubeUrl: e?.youtubeUrl ?? '',
    };
  })();

  let f = $state({ ...start });
  let photos = $state<PhotoView[]>([]);
  let photosChanged = $state(false);
  let history = $state(0);
  let error = $state('');
  let busy = $state(false);
  let addingPhotos = $state(false);

  const dirty = $derived(photosChanged || addingPhotos || JSON.stringify(f) !== JSON.stringify(start));

  onMount(() => {
    if (exercise?.id != null) {
      const id = exercise.id;
      countHistory(id).then((n) => (history = n));
      getPhotos(id).then((list) => (photos = list.map((p) => ({ id: p.id, blob: p.blob, url: URL.createObjectURL(p.blob), set: p.set }))));
    }
    return () => photos.forEach((p) => URL.revokeObjectURL(p.url));
  });

  async function addPhotos(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const files = [...(input.files ?? [])];
    input.value = '';
    addingPhotos = true;
    for (const file of files) {
      const blob = await shrinkImage(file);
      photos.push({ blob, url: URL.createObjectURL(blob) });
    }
    photosChanged = files.length > 0 || photosChanged;
    addingPhotos = false;
  }

  function removePhoto(i: number) {
    URL.revokeObjectURL(photos[i].url);
    photos.splice(i, 1);
    photosChanged = true;
  }

  function movePhoto(i: number, delta: number) {
    const j = i + delta;
    if (j < 0 || j >= photos.length) return;
    [photos[i], photos[j]] = [photos[j], photos[i]];
    photosChanged = true;
  }

  /** Tapping a muscle steps it through: not used, primary, secondary, not used. */
  function cycleMuscle(id: string) {
    if (f.primary.includes(id)) {
      f.primary = f.primary.filter((m) => m !== id);
      f.secondary = [...f.secondary, id];
    } else if (f.secondary.includes(id)) {
      f.secondary = f.secondary.filter((m) => m !== id);
    } else {
      f.primary = [...f.primary, id];
    }
  }
  const muscleState = (id: string) => (f.primary.includes(id) ? 'primary' : f.secondary.includes(id) ? 'secondary' : '');
  const suggestion = $derived(suggestMuscles(f.name, f.muscleGroup));
  function useSuggestion() {
    f.primary = [...suggestion.primaryMuscles];
    f.secondary = [...suggestion.secondaryMuscles];
  }
  // Muscles in the app's order, so saving doesn't depend on the order they were tapped.
  const ordered = (ids: string[]) => MUSCLES.map((m) => m.id as string).filter((m) => ids.includes(m));

  const withScheme = (u: string) => (u && !/^https?:\/\//i.test(u) ? `https://${u}` : u);

  async function save() {
    // Photos still being shrunk would be left out.
    if (addingPhotos) return;
    error = '';
    const name = f.name.trim().replace(/\s+/g, ' ');
    const reps = parseReps(f.reps);
    if (!name) return (error = 'Enter a name.');
    if (otherNames.some((n) => n.toLowerCase() === name.toLowerCase())) return (error = 'Another exercise already has that name.');
    if (reps.length === 0) return (error = 'Enter at least one number for default reps, such as 12, 10, 10.');
    busy = true;
    try {
      const ex: Exercise = {
        ...(exercise?.id != null ? { id: exercise.id } : {}),
        name,
        muscleGroup: f.muscleGroup.trim() || 'Other',
        measure: f.measure,
        usesWeight: f.usesWeight,
        primaryMuscles: ordered(f.primary),
        secondaryMuscles: ordered(f.secondary),
        defaultReps: reps,
        notes: f.notes.trim(),
        instructions: f.instructions.trim(),
        tips: f.tips.trim(),
        url: linksText(parseLinks(f.url)),
        furtherReading: linksText(parseLinks(f.furtherReading)),
        youtubeUrl: withScheme(f.youtubeUrl.trim()),
        hidden: exercise?.hidden ?? false,
      };
      await saveExercise(ex, photos.map((p) => ({ id: p.id, blob: p.blob })));
      onClose(true);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
      busy = false;
    }
  }

  onMountGuard(() => setLeaveGuard(() => !dirty || askDiscard()));

  async function cancel() {
    if (dirty && !(await askDiscard())) return;
    onClose(false);
  }

  async function toggleHidden() {
    if (!exercise?.id) return;
    await setHidden(exercise.id, !exercise.hidden);
    onClose(true);
  }

  async function remove() {
    if (!exercise?.id) return;
    if (!(await ask({ title: `Delete ${exercise.name}?`, message: "This can't be undone.", ok: 'Delete', danger: true }))) return;
    try {
      await deleteExercise(exercise.id);
      onClose(true);
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }
  }
</script>

<div class="screen">
  <ScreenHeader title={exercise ? 'EDIT EXERCISE' : 'NEW EXERCISE'} backLabel="Back" onBack={cancel} />

  <label class="field">
    <span>Name</span>
    <input class="input" bind:value={f.name} autocomplete="off" />
  </label>

  <label class="field">
    <span>Muscle group</span>
    <input class="input" bind:value={f.muscleGroup} list="muscle-groups" autocomplete="off" placeholder="Chest" />
    <datalist id="muscle-groups">
      {#each groups as g (g)}<option value={g}></option>{/each}
    </datalist>
  </label>

  <div class="field">
    <span>Muscles worked</span>
    <div class="muscle-pick">
      <div class="pick-body">
        <BodyDiagram primary={f.primary} secondary={f.secondary} labels onTap={cycleMuscle} />
      </div>
      <div class="legend">
        <span><i class="swatch primary"></i>Primary</span>
        <span><i class="swatch secondary"></i>Secondary</span>
      </div>
      <div class="chips">
        {#each MUSCLES as m (m.id)}
          <button class="chip {muscleState(m.id)}" onclick={() => cycleMuscle(m.id)}>
            {m.label}{#if muscleState(m.id)}<span class="chip-tag">{muscleState(m.id) === 'primary' ? ' · 1st' : ' · 2nd'}</span>{/if}
          </button>
        {/each}
      </div>
      {#if f.primary.length + f.secondary.length === 0 && suggestion.primaryMuscles.length > 0}
        <button class="btn btn-wide" onclick={useSuggestion}>Fill in from the muscle group</button>
      {/if}
    </div>
    <div class="hint">Tap a muscle on the body or in the list: once for primary, twice for secondary, three times to clear.</div>
  </div>

  <div class="field">
    <span>Count</span>
    <div class="seg" role="group" aria-label="Count">
      <button class:on={f.measure === 'reps'} aria-pressed={f.measure === 'reps'} onclick={() => (f.measure = 'reps')}>Reps</button>
      <button class:on={f.measure === 'seconds'} aria-pressed={f.measure === 'seconds'} onclick={() => (f.measure = 'seconds')}>Seconds</button>
    </div>
    <div class="hint">Seconds suits holds like a plank.</div>
  </div>

  <div class="field">
    <span>Uses weight</span>
    <div class="seg" role="group" aria-label="Uses weight">
      <button class:on={f.usesWeight} aria-pressed={f.usesWeight} onclick={() => (f.usesWeight = true)}>Yes</button>
      <button class:on={!f.usesWeight} aria-pressed={!f.usesWeight} onclick={() => (f.usesWeight = false)}>No</button>
    </div>
    <div class="hint">Choose No for bodyweight exercises; the workout screen then shows only {f.measure === 'seconds' ? 'seconds' : 'reps'}.</div>
  </div>

  <label class="field">
    <span>Default {f.measure === 'seconds' ? 'seconds' : 'reps'} per set</span>
    <input class="input" bind:value={f.reps} inputmode="text" placeholder="12, 10, 10" />
    <div class="hint">Used the first time you do this exercise. Separate sets with commas.</div>
  </label>

  {#if start.notes}
    <!-- Only for exercises that still have one from before workout notes. -->
    <label class="field">
      <span>Permanent note</span>
      <input class="input" bind:value={f.notes} placeholder="Shown during the workout" />
      <div class="hint">Tips are a better place for this now. Once it's empty, this box goes away.</div>
    </label>
  {/if}

  <div class="field">
    <span>Photos</span>
    {#if photos.length}
      <div class="photos">
        {#each photos as p, i (p.url)}
          <div class="photo">
            <img use:drawing src={p.url} alt="Photo {i + 1} of {f.name || 'exercise'}" />
            {#if p.set}<div class="photo-set">{p.set === 'female' ? 'Female' : 'Male'}</div>{/if}
            <div class="photo-actions">
              <button aria-label="Move photo left" onclick={() => movePhoto(i, -1)} disabled={i === 0}>‹</button>
              <button aria-label="Remove photo" onclick={() => removePhoto(i)}>✕</button>
              <button aria-label="Move photo right" onclick={() => movePhoto(i, 1)} disabled={i === photos.length - 1}>›</button>
            </div>
          </div>
        {/each}
      </div>
    {/if}
    <label class="btn btn-wide add-photo">
      {addingPhotos ? 'Adding…' : '+ Add photos'}
      <input type="file" accept="image/*" multiple onchange={addPhotos} disabled={addingPhotos} />
    </label>
    <div class="hint">Take a photo or choose from your library. Photos are shrunk to save space.{#if photos.some((p) => p.set)}{' '}Ones marked Male or Female show with that choice in Settings › Appearance.{/if}</div>
  </div>

  <label class="field">
    <span>Instructions</span>
    <textarea class="input" bind:value={f.instructions}></textarea>
  </label>

  <label class="field">
    <span>Tips</span>
    <textarea class="input" bind:value={f.tips}></textarea>
  </label>

  <label class="field">
    <span>Links: web articles and more videos (one per line: title, then link)</span>
    <textarea class="input links" rows="3" bind:value={f.url} placeholder="Article title https://" autocomplete="off" spellcheck="false"></textarea>
  </label>

  <label class="field">
    <span>YouTube link</span>
    <input class="input" type="url" inputmode="url" bind:value={f.youtubeUrl} placeholder="https://www.youtube.com/watch?v=…" autocomplete="off" />
  </label>

  <label class="field">
    <span>Further reading: journal articles (one per line: title, then link)</span>
    <textarea class="input links" rows="3" bind:value={f.furtherReading} placeholder="Study title https://" autocomplete="off" spellcheck="false"></textarea>
  </label>

  {#if error}<p class="error" role="alert">{error}</p>{/if}

  <div class="actions">
    <button class="btn" onclick={cancel}>Cancel</button>
    <button class="btn btn-primary" onclick={save} disabled={busy || addingPhotos}>{addingPhotos ? 'Adding photos…' : 'Save'}</button>
  </div>

  {#if exercise}
    <div class="danger-zone">
      {#if history > 0}
        <button class="btn btn-wide" onclick={toggleHidden}>{exercise.hidden ? 'Unhide exercise' : 'Hide exercise'}</button>
        <p class="hint">
          {exercise.hidden
            ? 'Hidden exercises stay out of lists and routines but keep their history.'
            : 'This exercise has history, so it can be hidden but not deleted.'}
        </p>
      {:else}
        <button class="btn btn-wide btn-danger" onclick={remove}>Delete exercise</button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .links {
    min-height: 0;
  }
  .muscle-pick {
    background: var(--panel);
    border: 1px solid var(--line-2);
    border-radius: 12px;
    padding: 12px;
  }
  .pick-body {
    max-width: 320px;
    margin: 0 auto;
  }
  .legend {
    display: flex;
    justify-content: center;
    gap: 18px;
    margin: 8px 0 12px;
    font-size: 0.85rem;
    color: var(--text-2);
  }
  .swatch {
    display: inline-block;
    width: 12px;
    height: 12px;
    border-radius: 3px;
    margin-right: 6px;
    vertical-align: -1px;
  }
  .swatch.primary,
  .chip.primary {
    background: var(--muscle-primary);
  }
  .swatch.secondary,
  .chip.secondary {
    background: var(--muscle-secondary);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 4px;
  }
  .chip {
    border: 1px solid var(--line-2);
    background: var(--panel-2);
    color: var(--text);
    border-radius: 999px;
    padding: 6px 11px;
    font-size: 0.85rem;
  }
  .chip.primary {
    border-color: transparent;
    color: #fff;
  }
  .chip.secondary {
    border-color: transparent;
    color: #111;
  }
  .chip-tag {
    font-size: 0.75rem;
    opacity: 0.85;
  }
  .muscle-pick .btn-wide {
    margin-top: 10px;
  }
  .photos {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    margin-bottom: 8px;
  }
  .photo {
    background: var(--picture-bg);
    border: 1px solid var(--line-2);
    border-radius: 10px;
    overflow: hidden;
  }
  .photo img {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
  }
  .photo-set {
    padding: 4px 0;
    text-align: center;
    font-size: 0.8rem;
    color: var(--muted);
    background: var(--panel-2);
  }
  .photo-actions {
    display: flex;
  }
  .photo-actions button {
    flex: 1;
    background: none;
    border: none;
    border-top: 1px solid var(--line-2);
    padding: 6px 0;
    font-size: 1rem;
  }
  .add-photo {
    display: block;
    text-align: center;
  }
  .add-photo input {
    display: none;
  }
</style>
