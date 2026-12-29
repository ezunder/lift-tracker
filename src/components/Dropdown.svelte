<script lang="ts" generics="T extends string">
  // A small menu that opens under its button, in place of the phone's own full-width one.
  import { tick } from 'svelte';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';

  let {
    label,
    value,
    options,
    onPick,
  }: {
    /** What is being chosen, for screen readers. */
    label: string;
    value: T;
    options: readonly { id: T; label: string }[];
    onPick: (id: T) => void;
  } = $props();

  let open = $state(false);
  /** Opens above the button when there isn't room below. */
  let up = $state(false);
  let button = $state<HTMLButtonElement>();
  let menu = $state<HTMLElement>();

  // The menu is a layer, so the back gesture closes it rather than the screen.
  async function show() {
    if (open) return;
    open = true;
    up = false;
    openLayer(() => (open = false), true);
    await tick();
    if (menu && button) up = menu.offsetHeight + 14 > innerHeight - button.getBoundingClientRect().bottom && menu.offsetHeight + 14 < button.getBoundingClientRect().top;
    menu?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
  }

  async function hide() {
    if (!open) return;
    await goBack();
    button?.focus({ preventScroll: true });
  }

  async function pick(id: T) {
    await hide();
    if (id !== value) onPick(id);
  }

  function onKey(e: KeyboardEvent) {
    const items = [...(menu?.querySelectorAll('button') ?? [])];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape' || e.key === 'Tab') hide();
    else if (e.key === 'ArrowDown') items[(at + 1) % items.length]?.focus();
    else if (e.key === 'ArrowUp') items[(at - 1 + items.length) % items.length]?.focus();
    else return;
    e.preventDefault();
  }
</script>

<div class="dropdown">
  <!-- Pressing it doesn't close the keyboard first, which could move it out from under the finger. -->
  <button
    class="input trigger"
    bind:this={button}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-label="{label}: {options.find((o) => o.id === value)?.label}"
    onmousedown={(e) => e.preventDefault()}
    onclick={show}
  >
    <!-- Every label takes up the same spot, so the button is always as wide as the longest. -->
    <span class="labels">{#each options as o (o.id)}<span class:off={o.id !== value}>{o.label}</span>{/each}</span>
    <svg class:open viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5 6 6l4.5-4.5" /></svg>
  </button>

  {#if open}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Escape also closes it) -->
    <div class="outside" onclick={hide}></div>
    <div class="menu" class:up role="menu" tabindex="-1" aria-label={label} bind:this={menu} onkeydown={onKey}>
      {#each options as o (o.id)}
        <button role="menuitemradio" aria-checked={o.id === value} onclick={() => pick(o.id)}>
          <span>{o.label}</span>
          {#if o.id === value}<svg viewBox="0 0 14 11" aria-hidden="true"><path d="M1.5 5.5 5 9l7.5-7.5" /></svg>{/if}
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .dropdown {
    position: relative;
  }
  .trigger {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 100%;
    padding: 8px 10px;
    text-align: left;
    white-space: nowrap;
  }
  .labels {
    flex: 1;
    display: grid;
  }
  .labels span {
    grid-area: 1 / 1;
  }
  .off {
    visibility: hidden;
  }
  svg {
    flex: none;
    fill: none;
    stroke: var(--muted);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .trigger svg {
    width: 11px;
    transition: transform 0.15s;
  }
  .trigger svg.open {
    transform: rotate(180deg);
  }
  .outside {
    position: fixed;
    inset: 0;
    z-index: 70;
  }
  .menu {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 71;
    min-width: 100%;
    padding: 4px;
    background: var(--panel-2);
    border: 1px solid var(--line-2);
    border-radius: 12px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    transform-origin: top right;
    animation: grow 0.12s ease-out;
  }
  .menu.up {
    top: auto;
    bottom: calc(100% + 6px);
    transform-origin: bottom right;
  }
  :global(:root[data-theme='light']) .menu {
    background: var(--panel);
  }
  .menu button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    width: 100%;
    min-height: 42px;
    padding: 8px 10px;
    background: none;
    border: none;
    border-radius: 8px;
    font-size: 0.95rem;
    text-align: left;
    white-space: nowrap;
  }
  .menu button:active {
    background: var(--panel-3);
  }
  .menu button[aria-checked='true'] {
    color: var(--blue);
    font-weight: 700;
  }
  /* Readable on the dark menu, where the usual blue is too dim. */
  :global(:root[data-theme='dark']) .menu button[aria-checked='true'] {
    color: var(--cyan);
  }
  .menu svg {
    width: 14px;
    stroke: currentColor;
  }
  @keyframes grow {
    from {
      opacity: 0;
      transform: scale(0.95);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .menu {
      animation: none;
    }
    .trigger svg {
      transition: none;
    }
  }
</style>
