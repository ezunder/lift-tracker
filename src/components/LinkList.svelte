<script lang="ts">
  // An exercise's links or further reading: compact rows, each with an icon for what it opens.
  import { siteName, sortedLinks, type LinkKind } from '../lib/links.ts';

  let { text, journals = false }: { text: string; journals?: boolean } = $props();

  const links = $derived(sortedLinks(text, journals));
  const NAMES: Record<LinkKind, string> = { video: 'Video', web: 'Web article', journal: 'Journal article' };
</script>

{#each links as l, i (i)}
  {#if l.url}
    <a class="link" href={l.url} target="_blank" rel="noopener noreferrer">
      <span class="icon {l.kind}" role="img" aria-label={NAMES[l.kind]}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {#if l.kind === 'video'}
            <path class="solid" d="M8 5.5v13l10.5-6.5z" />
          {:else if l.kind === 'web'}
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3c3 3 3.6 6 3.6 9S15 18 12 21c-3-3-3.6-6-3.6-9S9 6 12 3z" />
          {:else}
            <path d="M12 5 2 10l10 5 10-5z" />
            <path d="M6 12.5V17c1.7 1.5 3.7 2.2 6 2.2s4.3-.7 6-2.2v-4.5M22 10v5.5" />
          {/if}
        </svg>
      </span>
      <span class="name">{l.label || siteName(l.url)}</span>
      <span class="arrow" aria-hidden="true">↗</span>
    </a>
  {:else}
    <p class="plain">{l.label}</p>
  {/if}
{/each}

<style>
  .link {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    margin-bottom: 5px;
    padding: 7px 10px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 10px;
    color: var(--text);
    font-size: 0.85rem;
    font-weight: 500;
    line-height: 1.3;
    text-decoration: none;
  }
  .name {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .arrow {
    color: var(--muted);
  }
  .icon {
    flex: none;
    width: 24px;
    height: 24px;
    padding: 3.5px;
    border-radius: 6px;
  }
  .icon.video {
    background: #d92d20;
  }
  .icon.web {
    background: #1769d2;
  }
  .icon.journal {
    background: #7047c9;
  }
  svg {
    display: block;
    width: 100%;
    height: 100%;
    fill: none;
    stroke: #fff;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .solid {
    fill: #fff;
  }
  .plain {
    margin: 6px 0;
    color: var(--text-2);
    font-size: 0.85rem;
  }
</style>
