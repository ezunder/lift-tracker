<script lang="ts">
  // The pop-up for writing today's note about an exercise. The parent opens it as a layer.
  import { onMount, untrack } from 'svelte';
  import { askDiscard } from '../lib/dialog.svelte.ts';
  import { goBack, setLeaveGuard } from '../lib/nav.svelte.ts';
  import { NOTE_MAX } from '../lib/notes.ts';

  let {
    name,
    initial,
    onSave,
  }: {
    /** The exercise's name. */
    name: string;
    /** Today's note so far; empty for a new one. */
    initial: string;
    onSave: (text: string, skip: boolean) => Promise<void>;
  } = $props();

  let text = $state(untrack(() => initial));
  let busy = $state(false);
  let box = $state<HTMLTextAreaElement>();
  const dirty = $derived(text.trim() !== initial);
  const deleting = $derived(!!initial && !text.trim());

  onMount(() => {
    box?.focus();
    return setLeaveGuard(() => !dirty || askDiscard());
  });

  async function save(skip: boolean) {
    if (busy) return;
    busy = true;
    try {
      await onSave(text.trim(), skip);
    } finally {
      busy = false;
    }
  }

  async function cancel() {
    if (dirty && !(await askDiscard())) return;
    goBack();
  }
</script>

<div class="overlay">
  <div class="card" role="dialog" aria-modal="true" aria-labelledby="note-title">
    <h2 id="note-title">Note for today</h2>
    <p>You'll see this next time you do {name}.</p>
    <textarea class="input" bind:this={box} bind:value={text} rows="3" maxlength={NOTE_MAX} aria-labelledby="note-title" placeholder="Left shoulder pain"></textarea>
    <button class="btn btn-primary btn-wide" onclick={() => save(false)} disabled={busy || !dirty}>{deleting ? 'Delete note' : 'Save note'}</button>
    <button class="btn btn-wide" onclick={() => save(true)} disabled={busy || !text.trim()}>Save and skip exercise</button>
    <button class="btn btn-wide" onclick={cancel} disabled={busy}>Cancel</button>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 100;
    overflow-y: auto;
    background: rgba(0, 0, 0, 0.7);
    /* Near the top, so the keyboard doesn't cover the buttons. */
    padding: calc(env(safe-area-inset-top) + 9vh) 16px 24px;
  }
  .card {
    max-width: 420px;
    margin: 0 auto;
    display: grid;
    gap: 10px;
    padding: 18px;
    background: var(--panel);
    border: 1px solid var(--line-2);
    border-radius: 16px;
  }
  h2 {
    margin: 0;
    font-size: 1.15rem;
  }
  p {
    margin: 0;
    color: var(--muted);
    font-size: 0.9rem;
  }
  textarea {
    resize: vertical;
    font-family: inherit;
  }
</style>
