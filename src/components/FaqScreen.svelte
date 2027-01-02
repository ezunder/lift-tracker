<script lang="ts">
  import { FAQ } from '../lib/faq.ts';
  import { samsungInternet } from '../lib/install.svelte.ts';
  import ScreenHeader from './ScreenHeader.svelte';

  /** A link inside an answer opens another question, or goes to the heading of a group of them. */
  function follow(e: MouseEvent) {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-question]')?.dataset.question;
    const el = id && document.getElementById(`faq-${id}`);
    if (!el) return;
    if (el instanceof HTMLDetailsElement) el.open = true;
    el.scrollIntoView({ block: 'start' });
    (el.querySelector('summary') ?? el).focus({ preventScroll: true });
  }
</script>

<div class="screen">
  <ScreenHeader title="Help" />

  {#each FAQ as group (group.title)}
    <h2 id="faq-{group.id}" tabindex="-1">{group.title}</h2>
    {#if group.intro}<p class="muted intro">{group.intro}</p>{/if}
    <div class="group">
      {#each group.questions.filter((q) => !q.samsungOnly || samsungInternet) as q (q.id)}
        <details id="faq-{q.id}">
          <summary><span class="grow">{q.question}</span><span class="arrow" aria-hidden="true">▾</span></summary>
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (the buttons inside handle keys) -->
          <div class="answer" onclick={follow}>{@html q.answer}</div>
        </details>
      {/each}
    </div>
  {/each}
</div>

<style>
  h2 {
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: var(--cyan);
    margin: 22px 0 8px;
    scroll-margin-top: 12px;
    outline: none;
  }
  .intro {
    margin: 0 0 10px;
    font-size: 0.88rem;
    line-height: 1.45;
  }
  .group {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 14px;
    overflow: hidden;
  }
  details {
    scroll-margin-top: 12px;
  }
  details + details {
    border-top: 1px solid var(--line);
  }
  summary {
    display: flex;
    gap: 10px;
    align-items: center;
    padding: 14px;
    color: var(--gold);
    font-weight: 700;
    line-height: 1.35;
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  .grow {
    flex: 1;
  }
  .arrow {
    color: var(--blue);
  }
  details[open] .arrow {
    transform: rotate(180deg);
  }
  .answer {
    padding: 0 14px 14px;
    line-height: 1.55;
    color: var(--text-2);
    overflow-wrap: anywhere;
  }
  .answer :global(h4) {
    margin: 14px 0 4px;
    color: var(--green-text);
    font-size: 0.95rem;
  }
  .answer :global(p) {
    margin: 8px 0;
  }
  .answer :global(ul),
  .answer :global(ol) {
    margin: 6px 0;
    padding-left: 22px;
  }
  .answer :global(li) {
    margin: 5px 0;
  }
  .answer :global(b) {
    color: var(--text);
  }
  .answer :global(a),
  .answer :global(button) {
    padding: 0;
    background: none;
    border: none;
    color: var(--blue);
    font: inherit;
    text-align: left;
    text-decoration: underline;
  }
  .answer :global(.lines) {
    width: 1.4em;
    height: 1.4em;
    vertical-align: -0.32em;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }
  .answer :global(.tip) {
    border-left: 3px solid var(--blue);
    padding-left: 10px;
    font-size: 0.92rem;
  }
</style>
