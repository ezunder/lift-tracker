<script lang="ts">
  // Text that shows its first lines with a "Show more" button when it's long.
  import { onMount, tick } from 'svelte';

  let { text, label }: { text: string; /** What the text is, for screen readers: "instructions". */ label: string } = $props();

  /** The band exercises' instructions start their lines with these. They're underlined, to stand out. */
  const HEADERS = /^(Anchor|Bands|Body Positioning|Movement)(?=:)/gim;
  /** The text in pieces: every second one is a header. */
  const parts = $derived(text.split(HEADERS));

  const LINES = 8;
  let el = $state<HTMLElement>();
  let long = $state(false);
  let open = $state(false);

  onMount(() => {
    const line = parseFloat(getComputedStyle(el!).lineHeight);
    // Not worth a button for only a few more lines.
    long = el!.scrollHeight > line * (LINES + 3);
  });

  async function toggle() {
    open = !open;
    if (open) return;
    // Closing from the bottom of a long text: keep the reader at this section.
    await tick();
    if (el!.getBoundingClientRect().top < 0) el!.scrollIntoView({ block: 'start' });
  }
</script>

<div class="text" class:closed={long && !open} style:--lines={LINES} bind:this={el}>{#each parts as part, i}{#if i % 2}<u>{part}</u>{:else}{part}{/if}{/each}</div>
{#if long}
  <button class="more" aria-expanded={open} aria-label="{open ? 'Show less' : 'Show more'} of the {label}" onclick={toggle}>
    {open ? 'Show less ▴' : 'Show more ▾'}
  </button>
{/if}

<style>
  .text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    line-height: 1.55;
    color: var(--text-2);
    scroll-margin-top: 48px;
  }
  u {
    text-underline-offset: 3px;
  }
  .closed {
    max-height: calc(var(--lines) * 1.55em);
    overflow: hidden;
    mask-image: linear-gradient(#000 calc(100% - 3.5em), transparent);
    -webkit-mask-image: linear-gradient(#000 calc(100% - 3.5em), transparent);
  }
  .more {
    display: block;
    width: 100%;
    padding: 10px;
    background: none;
    border: none;
    color: var(--blue);
    font-weight: 700;
  }
</style>
