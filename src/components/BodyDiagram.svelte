<script lang="ts">
  import { BACK, BACK_FIST, BACK_OUTLINE, FRONT, FRONT_FIST, FRONT_OUTLINE, type Shape } from '../lib/bodyShapes.ts';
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
  const H = $derived(labels ? 252 : 238);
</script>

{#snippet figure(outline: string, fist: string[], shapes: Shape[], dx: number, stretch: number)}
  <g transform="translate({dx} 0) scale(1 {stretch})">
    <path d={outline} class="skin" />
    {#each fist as line (line)}
      <path d={line} class="skin detail" />
      <path d={line} class="skin detail" transform="translate(100 0) scale(-1 1)" />
    {/each}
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

<svg class="body" viewBox="-11 -5 244 {H}" role="img" aria-hidden={onTap ? undefined : 'true'}>
  <!-- The front shapes are a little shorter than the back ones, so they are stretched to match. -->
  {@render figure(FRONT_OUTLINE, FRONT_FIST, FRONT, 0, 1.085)}
  {@render figure(BACK_OUTLINE, BACK_FIST, BACK, 122, 1)}
  {#if labels}
    <text x="50" y={H - 9}>Front</text>
    <text x="172" y={H - 9}>Back</text>
  {/if}
</svg>

<style>
  .body {
    display: block;
    width: 100%;
    height: 100%;
  }
  .skin {
    fill: var(--body-skin);
    stroke: var(--body-outline);
    stroke-width: 1.2;
    stroke-linejoin: round;
  }
  .skin.detail {
    stroke-width: 0.8;
    stroke-linecap: round;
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
