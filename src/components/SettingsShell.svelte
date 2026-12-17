<script lang="ts" module>
  export type SettingsTab = 'home' | 'exercises' | 'routines' | 'appearance' | 'data';
</script>

<script lang="ts">
  import { nav } from '../lib/nav.svelte.ts';
  import type { Exercise, Routine } from '../lib/types.ts';
  import AppearanceTab from './AppearanceTab.svelte';
  import DataTab from './DataTab.svelte';
  import ExercisesScreen from './ExercisesScreen.svelte';
  import HomeScreenTab from './HomeScreenTab.svelte';
  import RoutinesScreen from './RoutinesScreen.svelte';

  let {
    tab = $bindable('home'),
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
    { id: 'home', label: 'Home Screen', icon: '🏠' },
    { id: 'exercises', label: 'Exercises', icon: '📋' },
    { id: 'routines', label: 'Routines', icon: '🔁' },
    { id: 'appearance', label: 'Appearance', icon: '🎨' },
    { id: 'data', label: 'Data', icon: '💾' },
  ];

  /** Settings itself is one layer; an editor open inside a tab adds another. Hide the tabs then. */
  const editorOpen = $derived(nav.depth > 1);
</script>

{#if tab === 'home'}
  <HomeScreenTab {routines} {onChanged} />
{:else if tab === 'exercises'}
  <ExercisesScreen {exercises} {onChanged} />
{:else if tab === 'routines'}
  <RoutinesScreen {routines} {exercises} {onChanged} />
{:else if tab === 'appearance'}
  <AppearanceTab {onChanged} />
{:else}
  <DataTab onChanged={onRestored} />
{/if}

{#if !editorOpen}
  <nav class="tabbar" aria-label="Settings">
    {#each TABS as t (t.id)}
      <button
        class:active={tab === t.id}
        aria-current={tab === t.id ? 'page' : undefined}
        onclick={() => {
          tab = t.id;
          window.scrollTo({ top: 0 });
        }}
      >
        <span class="icon" aria-hidden="true">{t.icon}</span>
        <span>{t.label}</span>
      </button>
    {/each}
  </nav>
{/if}

<style>
  .tabbar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    background: var(--tabbar-bg);
    border-top: 1px solid var(--line);
    padding-bottom: env(safe-area-inset-bottom);
    z-index: 50;
  }
  .tabbar button {
    flex: 1;
    min-width: 0;
    height: var(--tabbar-h);
    background: none;
    border: none;
    color: var(--dim);
    font-size: 0.66rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    white-space: nowrap;
  }
  .tabbar .icon {
    font-size: 1.2rem;
    filter: grayscale(1);
    opacity: 0.6;
  }
  .tabbar button.active {
    color: var(--blue);
  }
  .tabbar button.active .icon {
    filter: none;
    opacity: 1;
  }
</style>
