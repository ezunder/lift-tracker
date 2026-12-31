<script lang="ts" module>
  export type SettingsTab = 'routines' | 'appearance' | 'data';
</script>

<script lang="ts">
  import { goBack, nav } from '../lib/nav.svelte.ts';
  import type { Exercise, Routine } from '../lib/types.ts';
  import AppearanceTab from './AppearanceTab.svelte';
  import DataTab from './DataTab.svelte';
  import RoutinesScreen from './RoutinesScreen.svelte';

  let {
    tab = $bindable('routines'),
    exercises,
    routines,
    onChanged,
    onRestored,
  }: {
    tab?: SettingsTab;
    exercises: Exercise[];
    routines: Routine[];
    onChanged: () => Promise<void>;
    onRestored: () => Promise<void>;
  } = $props();

  const TABS: { id: SettingsTab; label: string; icon: string }[] = [
    { id: 'routines', label: 'Routines', icon: '🔁' },
    { id: 'appearance', label: 'Appearance', icon: '🎨' },
    { id: 'data', label: 'Data', icon: '💾' },
  ];

  /** Settings itself is one layer; an editor open inside a tab adds another. It has its own header. */
  const editorOpen = $derived(nav.depth > 1);
</script>

{#if !editorOpen}
  <header>
    <button class="back" onclick={goBack}><span aria-hidden="true">‹</span> Home</button>
    <h1>SETTINGS</h1>
    <nav aria-label="Settings">
      {#each TABS as t (t.id)}
        <button
          class:active={tab === t.id}
          aria-current={tab === t.id ? 'page' : undefined}
          onclick={() => {
            tab = t.id;
            window.scrollTo({ top: 0 });
          }}
        >
          <span class="icon" aria-hidden="true">{t.icon}</span>{t.label}
        </button>
      {/each}
    </nav>
  </header>
{/if}

{#if tab === 'routines'}
  <RoutinesScreen {routines} {exercises} {onChanged} />
{:else if tab === 'appearance'}
  <AppearanceTab {onChanged} />
{:else}
  <DataTab onChanged={onRestored} />
{/if}

<style>
  /* Stays at the top while the page scrolls, to switch tabs from anywhere. */
  header {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    align-items: stretch;
    max-width: 560px;
    margin: 0 auto 16px;
    padding: calc(12px + env(safe-area-inset-top)) 14px 0;
    background: var(--bg);
    border-bottom: 1px solid var(--line);
  }
  h1 {
    flex: 1;
    align-self: center;
    margin: 0;
    font-size: clamp(0.95rem, 5vw, 1.2rem);
    font-weight: 800;
    letter-spacing: 0.5px;
    text-align: center;
  }
  .back {
    padding: 10px 4px 10px 0;
    background: none;
    border: none;
    color: var(--blue);
    font-size: 1rem;
    font-weight: 600;
    white-space: nowrap;
  }
  .back span {
    font-size: 1.4rem;
    line-height: 0;
    vertical-align: -1px;
  }
  nav {
    display: flex;
    margin-right: -4px;
  }
  nav button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    min-width: 44px;
    margin-bottom: -1px; /* the line under the chosen tab covers the header's */
    padding: 4px 4px 7px;
    background: none;
    border: none;
    border-bottom: 3px solid transparent;
    color: var(--muted);
    font-size: 0.68rem;
    font-weight: 600;
  }
  .icon {
    font-size: 1.3rem;
    filter: grayscale(1);
    opacity: 0.6;
  }
  nav .active {
    color: var(--blue);
    border-bottom-color: var(--blue);
  }
  .active .icon {
    filter: none;
    opacity: 1;
  }
</style>
