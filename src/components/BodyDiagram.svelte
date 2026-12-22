<script lang="ts">
  import { BACK, FRONT, type Shape } from '../lib/bodyShapes.ts';
  import { muscleLabel } from '../lib/muscles.ts';

  let {
    primary = [],
    secondary = [],
    labels = false,
    onTap,
  }: {
    primary?: readonly string[];
    secondary?: readonly string[];
    /** Show "Front" and "Back" under the figures. */
    labels?: boolean;
    /** Makes each muscle tappable, for choosing muscles. */
    onTap?: (id: string) => void;
  } = $props();

  const level = (id: string | null) => (id && primary.includes(id) ? 'primary' : id && secondary.includes(id) ? 'secondary' : '');
  const H = $derived(labels ? 236 : 222);
</script>

{#snippet figure(shapes: Shape[], dx: number)}
  <g transform="translate({dx} 0)">
    {#each shapes as [id, points], i (i)}
      {#if onTap && id}
        <polygon
          {points}
          class="m {level(id)} tap"
          role="button"
          tabindex="-1"
          aria-label={muscleLabel(id)}
          onclick={() => onTap(id)}
          onkeydown={(e) => e.key === 'Enter' && onTap(id)}
        />
      {:else}
        <polygon {points} class="m {level(id)}" />
      {/if}
    {/each}
  </g>
{/snippet}

<svg class="body" viewBox="-2 -2 216 {H}" role="img" aria-hidden={onTap ? undefined : 'true'}>
  {@render figure(FRONT, 0)}
  {@render figure(BACK, 112)}
  {#if labels}
    <text x="50" y={H - 4}>Front</text>
    <text x="162" y={H - 4}>Back</text>
  {/if}
</svg>

<style>
  .body {
    display: block;
    width: 100%;
    height: 100%;
  }
  .m {
    fill: var(--body-fill);
    stroke: var(--body-line);
    stroke-width: 0.5;
    stroke-linejoin: round;
  }
  .m.primary {
    fill: var(--muscle-primary);
  }
  .m.secondary {
    fill: var(--muscle-secondary);
  }
  .tap {
    cursor: pointer;
    outline: none;
  }
  text {
    fill: var(--muted);
    font-size: 11px;
    text-anchor: middle;
  }
</style>
