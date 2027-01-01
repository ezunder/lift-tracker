<script lang="ts">
  // On the Welcome screen: which figure to use for the muscle diagrams. Skipping it leaves the usual one.
  import { onMount } from 'svelte';
  import { getKV } from '../lib/db.ts';
  import { BODY_TYPES, prefs, saveBodyType } from '../lib/prefs.svelte.ts';
  import type { BodyType } from '../lib/bodyShapes.ts';
  import BodyDiagram from './BodyDiagram.svelte';

  /** With a setup link, whose exercises come with pictures of both. */
  let { pictures = false }: { pictures?: boolean } = $props();

  /** Nothing is marked until they have picked one. */
  let picked = $state(false);
  onMount(async () => (picked = (await getKV('bodyType')) != null));

  async function pick(type: BodyType) {
    picked = true;
    await saveBodyType(type);
  }
</script>

<fieldset>
  <legend>{pictures ? 'Which diagrams and pictures do you prefer?' : 'Which muscle diagram do you prefer?'}</legend>
  <div class="choices">
    {#each BODY_TYPES as t (t.id)}
      {@const on = picked && prefs.bodyType === t.id}
      <button class:on aria-pressed={on} onclick={() => pick(t.id)}>
        <span class="figure"><BodyDiagram type={t.id} frontOnly primary={['chest', 'quads']} secondary={['front-delts', 'abs']} /></span>
        <span>{t.label}{#if on}<span aria-hidden="true">&nbsp;✓</span>{/if}</span>
      </button>
    {/each}
  </div>
  <p class="muted">You can change this later in Settings.</p>
</fieldset>

<style>
  fieldset {
    margin: 16px 0 18px;
    padding: 0;
    border: none;
    min-width: 0;
  }
  legend {
    padding: 0;
    margin-bottom: 8px;
    font-weight: 700;
  }
  .choices {
    display: flex;
    gap: 10px;
  }
  button {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 10px 6px 8px;
    background: var(--panel-2);
    border: 2px solid var(--line-2);
    border-radius: 12px;
    color: var(--text);
    font-weight: 600;
  }
  button.on {
    border-color: var(--blue);
  }
  .figure {
    display: block;
    height: 150px;
    aspect-ratio: 1200 / 2360;
  }
  p {
    margin: 8px 0 0;
    font-size: 0.88rem;
    text-align: center;
  }
</style>
