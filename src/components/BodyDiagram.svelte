<script lang="ts">
  import { FIGURES, type BodyType, type Figure, type PartId } from '../lib/bodyShapes.ts';
  import { muscleLabel } from '../lib/muscles.ts';
  import { prefs } from '../lib/prefs.svelte.ts';

  let {
    primary = [],
    secondary = [],
    labels = false,
    type,
    frontOnly = false,
    onTap,
  }: {
    primary?: readonly string[];
    secondary?: readonly string[];
    /** Show "Front" and "Back" under the figures. */
    labels?: boolean;
    /** The male or female figure, if not the one chosen in Settings. */
    type?: BodyType;
    frontOnly?: boolean;
    /** Makes each muscle tappable, for choosing muscles. */
    onTap?: (id: string) => void;
  } = $props();

  const isMuscle = (id: PartId) => id !== 'other' && id !== 'skin' && id !== 'hair';
  const look = (id: PartId) => (id === 'skin' || id === 'hair' ? id : primary.includes(id) ? 'primary' : secondary.includes(id) ? 'secondary' : '');
  const H = $derived(labels ? 2490 : 2360);
  const figures = $derived(FIGURES[type ?? prefs.bodyType]);
</script>

{#snippet figure({ outline, parts, hair, mirror }: Figure, dx: number)}
  <g transform={mirror ? `translate(${dx + 1000} 0) scale(-1 1)` : `translate(${dx} 0)`}>
    <path d={outline} class="outline" />
    {#each parts as [id, ...paths] (id)}
      {#if onTap && isMuscle(id)}
        <g
          class="part {look(id)} tap"
          role="button"
          tabindex="-1"
          aria-label={muscleLabel(id)}
          onclick={() => onTap(id)}
          onkeydown={(e) => e.key === 'Enter' && onTap(id)}
        >
          {#each paths as d (d)}<path {d} />{/each}
        </g>
      {:else}
        <g class="part {look(id)}">
          {#each paths as d (d)}<path {d} />{/each}
        </g>
      {/if}
    {/each}
    {#if hair}
      <g class="strands">
        {#if hair.face}<path d={hair.face} />{/if}
        <path d={hair.shape} />
        <path d={hair.strands} class="strand" />
      </g>
    {/if}
  </g>
{/snippet}

<svg class="body" viewBox="-100 -20 {frontOnly ? 1200 : 2420} {H}" role="img" aria-hidden={onTap ? undefined : 'true'}>
  {@render figure(figures.front, 0)}
  {#if !frontOnly}{@render figure(figures.back, 1220)}{/if}
  {#if labels}
    <text x="500" y={H - 50}>Front</text>
    <text x="1720" y={H - 50}>Back</text>
  {/if}
</svg>

<style>
  .body {
    display: block;
    width: 100%;
    height: 100%;
  }
  .outline {
    fill: var(--body-skin);
    stroke: var(--body-outline);
    stroke-width: 12;
    stroke-linejoin: round;
  }
  .part {
    fill: var(--body-fill);
    stroke: var(--body-line);
    stroke-width: 5;
    stroke-linejoin: round;
  }
  .part.skin {
    fill: var(--body-skin);
  }
  .part.hair {
    fill: var(--body-line);
  }
  .strands {
    pointer-events: none; /* taps reach the neck behind it */
    fill: var(--body-skin);
    stroke: var(--body-outline);
    stroke-width: 9;
    stroke-linejoin: round;
  }
  .strand {
    fill: none;
    stroke-width: 4.5;
  }
  .part.primary {
    fill: var(--muscle-primary);
  }
  .part.secondary {
    fill: var(--muscle-secondary);
  }
  .tap {
    cursor: pointer;
    outline: none;
  }
  text {
    fill: var(--muted);
    font-size: 110px;
    text-anchor: middle;
  }
</style>
