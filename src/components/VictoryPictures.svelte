<script lang="ts">
  import { ask } from '../lib/dialog.svelte.ts';
  import { onMount } from 'svelte';
  import { DATA_FILE_ACCEPT, pickFile } from '../lib/files.ts';
  import { addPicturePack, addVictory, getVictory, parsePicturePack, removeVictory, savePicturePack } from '../lib/pictures.ts';

  let { onChanged }: { onChanged: () => void } = $props();

  let pics = $state<{ id: number; url: string }[]>([]);
  let busy = $state(false);
  let note = $state('');
  let error = $state('');

  async function refresh() {
    for (const p of pics) URL.revokeObjectURL(p.url);
    pics = (await getVictory()).map((v) => ({ id: v.id!, url: URL.createObjectURL(v.blob) }));
  }

  onMount(() => {
    refresh();
    return () => pics.forEach((p) => URL.revokeObjectURL(p.url));
  });

  async function run(action: () => Promise<string | void>) {
    busy = true;
    note = '';
    error = '';
    try {
      note = (await action()) ?? '';
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
      await refresh();
    }
  }

  async function add(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const files = [...(input.files ?? [])];
    input.value = '';
    if (!files.length) return;
    await run(async () => {
      const n = await addVictory(files);
      return `Added ${n} picture${n === 1 ? '' : 's'}.`;
    });
  }

  const remove = async (id: number) => {
    if (await ask({ title: 'Remove this picture?', ok: 'Remove', danger: true })) run(async () => void (await removeVictory(id)));
  };

  const openPack = () =>
    run(async () => {
      const file = await pickFile(DATA_FILE_ACCEPT);
      if (!file) return;
      const r = await addPicturePack(parsePicturePack(await file.text()));
      onChanged();
      const parts = [`${r.victoryAdded} end-of-workout picture${r.victoryAdded === 1 ? '' : 's'}`, `${r.photosAdded} exercise photo${r.photosAdded === 1 ? '' : 's'}`];
      let msg = `Added ${parts.join(' and ')}.`;
      if (r.skipped) msg += ` ${r.skipped} already in the app ${r.skipped === 1 ? 'was' : 'were'} skipped.`;
      if (r.unmatched.length) msg += ` No exercise is named ${r.unmatched.map((n) => `"${n}"`).join(', ')}, so ${r.unmatched.length === 1 ? 'its photos were' : 'their photos were'} left out.`;
      return msg;
    });

  const savePack = () => run(async () => ((await savePicturePack()) ? 'Picture pack saved.' : undefined));
</script>

<section class="settings-card">
  <h2>End-of-workout pictures</h2>
  <p class="muted">One is shown at random when you finish a routine. They stay on this phone and in picture packs and full backups.</p>

  {#if pics.length}
    <div class="grid">
      {#each pics as p, i (p.id)}
        <div class="pic">
          <img src={p.url} alt="End-of-workout picture {i + 1}" />
          <button class="remove" aria-label="Remove this picture" onclick={() => remove(p.id)} disabled={busy}>×</button>
        </div>
      {/each}
    </div>
  {:else}
    <p class="hint">No pictures yet.</p>
  {/if}

  <label class="btn btn-primary btn-wide add" class:disabled={busy}>
    Add pictures
    <input type="file" accept="image/*" multiple onchange={add} disabled={busy} />
  </label>

  <h3>Picture packs</h3>
  <p class="muted small">A file of end-of-workout pictures and exercise photos: the way to back up pictures, since ordinary backup files leave them out. Also for moving them to another phone. Opening one adds its pictures to what's here; nothing is removed.</p>
  <div class="row">
    <button class="btn" onclick={openPack} disabled={busy}>Open a pack</button>
    <button class="btn" onclick={savePack} disabled={busy}>Save a pack</button>
  </div>

  {#if note}<p class="note" role="status">{note}</p>{/if}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
</section>

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
    gap: 6px;
    margin-bottom: 12px;
  }
  .pic {
    position: relative;
    aspect-ratio: 1;
    border-radius: 8px;
    overflow: hidden;
    background: var(--panel-2);
  }
  .pic img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .remove {
    position: absolute;
    top: 3px;
    right: 3px;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    border: none;
    background: rgba(0, 0, 0, 0.7);
    color: #fff;
    font-size: 1.1rem;
    line-height: 1;
  }
  .add input {
    display: none;
  }
  .add.disabled {
    opacity: 0.5;
    pointer-events: none;
  }
  h3 {
    font-size: 0.95rem;
    margin: 18px 0 4px;
  }
  .small {
    font-size: 0.85rem;
    margin: 0 0 10px;
  }
  .row {
    display: flex;
    gap: 8px;
  }
  .row .btn {
    flex: 1;
  }
  .note {
    color: var(--ok-text);
    font-size: 0.9rem;
    margin: 10px 0 0;
  }
  .error {
    margin: 10px 0 0;
  }
</style>
