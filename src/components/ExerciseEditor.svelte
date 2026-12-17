<script lang="ts">
  import ScreenHeader from './ScreenHeader.svelte';
  import { ask, askDiscard } from '../lib/dialog.svelte.ts';
  import { onMount as onMountGuard } from 'svelte';
  import { setLeaveGuard } from '../lib/nav.svelte.ts';
  import { onMount } from 'svelte';
  import { countHistory, deleteExercise, getPhotos, saveExercise, setHidden } from '../lib/edit.ts';
  import { parseReps } from '../lib/format.ts';
  import { shrinkImage } from '../lib/images.ts';
  import type { Exercise, Measure } from '../lib/types.ts';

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
  }

  const start = (() => {
    const e = exercise;
    return {
      name: e?.name ?? '',
      muscleGroup: e?.muscleGroup ?? '',
      measure: (e?.measure ?? 'reps') as Measure,
      usesWeight: e?.usesWeight ?? true,
      reps: (e?.defaultReps ?? [12, 12, 12]).join(', '),
      notes: e?.notes ?? '',
      instructions: e?.instructions ?? '',
      tips: e?.tips ?? '',
      url: e?.url ?? '',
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

  const dirty = $derived(photosChanged || JSON.stringify(f) !== JSON.stringify(start));

  onMount(() => {
    if (exercise?.id != null) {
      const id = exercise.id;
      countHistory(id).then((n) => (history = n));
      getPhotos(id).then((list) => (photos = list.map((p) => ({ id: p.id, blob: p.blob, url: URL.createObjectURL(p.blob) }))));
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

  const withScheme = (u: string) => (u && !/^https?:\/\//i.test(u) ? `https://${u}` : u);

  async function save() {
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
        defaultReps: reps,
        notes: f.notes.trim(),
        instructions: f.instructions.trim(),
        tips: f.tips.trim(),
        url: withScheme(f.url.trim()),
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
  <ScreenHeader title={exercise ? 'EDIT EXERCISE' : 'NEW EXERCISE'} backLabel="Exercises" onBack={cancel} />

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

  <label class="field">
    <span>Notes</span>
    <input class="input" bind:value={f.notes} placeholder="Shown during the workout" />
  </label>

  <div class="field">
    <span>Photos</span>
    {#if photos.length}
      <div class="photos">
        {#each photos as p, i (p.url)}
          <div class="photo">
            <img src={p.url} alt="Photo {i + 1} of {f.name || 'exercise'}" />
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
    <div class="hint">Take a photo or choose from your library. Photos are shrunk to save space.</div>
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
    <span>Web link</span>
    <input class="input" type="url" inputmode="url" bind:value={f.url} placeholder="https://" autocomplete="off" />
  </label>

  <label class="field">
    <span>YouTube link</span>
    <input class="input" type="url" inputmode="url" bind:value={f.youtubeUrl} placeholder="https://www.youtube.com/watch?v=…" autocomplete="off" />
  </label>

  {#if error}<p class="error" role="alert">{error}</p>{/if}

  <div class="actions">
    <button class="btn" onclick={cancel}>Cancel</button>
    <button class="btn btn-primary" onclick={save} disabled={busy}>Save</button>
  </div>

  {#if exercise}
    <div class="danger-zone">
      {#if history > 0}
        <button class="btn btn-wide" onclick={toggleHidden}>{exercise.hidden ? 'Unhide exercise' : 'Hide exercise'}</button>
        <p class="hint">
          {exercise.hidden
            ? 'Hidden exercises stay out of lists and routines but keep their history.'
            : `This exercise has ${history} logged sets, so it can be hidden but not deleted.`}
        </p>
      {:else}
        <button class="btn btn-wide btn-danger" onclick={remove}>Delete exercise</button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .photos {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    margin-bottom: 8px;
  }
  .photo {
    background: var(--panel);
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
