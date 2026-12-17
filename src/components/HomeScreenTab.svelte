<script lang="ts">
  import { isOnHome, saveRoutineOrder, setOnHome } from '../lib/edit.ts';
  import type { Routine } from '../lib/types.ts';
  import ScreenHeader from './ScreenHeader.svelte';

  let { routines, onChanged }: { routines: Routine[]; onChanged: () => Promise<void> } = $props();

  const shownCount = $derived(routines.filter(isOnHome).length);

  async function toggle(r: Routine) {
    await setOnHome(r.id!, !isOnHome(r));
    await onChanged();
  }

  async function move(i: number, delta: number) {
    const j = i + delta;
    if (j < 0 || j >= routines.length) return;
    const list = $state.snapshot(routines) as Routine[];
    [list[i], list[j]] = [list[j], list[i]];
    await saveRoutineOrder(list);
    await onChanged();
  }
</script>

<div class="screen with-tabs">
  <ScreenHeader title="HOME SCREEN" />
  <p class="muted intro">
    Choose the routines on the start screen and their order. The rest are a tap away under <b>Other Routines</b>, which shows the full list in this order.
  </p>
  <p class="hint">{shownCount} of {routines.length} shown</p>

  {#each routines as r, i (r.id)}
    <div class="list-row" class:off={!isOnHome(r)}>
      <label class="grow pick">
        <input type="checkbox" checked={isOnHome(r)} onchange={() => toggle(r)} />
        <span>{r.name}</span>
      </label>
      <button class="btn small" aria-label="Move {r.name} up" onclick={() => move(i, -1)} disabled={i === 0}>↑</button>
      <button class="btn small" aria-label="Move {r.name} down" onclick={() => move(i, 1)} disabled={i === routines.length - 1}>↓</button>
    </div>
  {:else}
    <p class="muted center">No routines yet. Make one in the Routines tab.</p>
  {/each}
</div>

<style>
  .intro {
    font-size: 0.9rem;
    margin: 0 0 4px;
  }
  .hint {
    margin: 0 0 12px;
  }
  .pick {
    display: flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;
    min-height: 32px;
  }
  .pick input {
    width: 22px;
    height: 22px;
    accent-color: var(--blue);
    flex: none;
  }
  .off .pick span {
    color: var(--muted);
  }
  .btn.small {
    padding: 6px 12px;
  }
  .center {
    text-align: center;
  }
</style>
