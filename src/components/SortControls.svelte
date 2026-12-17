<script lang="ts">
  import { SORTS, type ExerciseSort } from '../lib/organize.ts';

  let {
    search = $bindable(''),
    sort,
    onSort,
  }: { search?: string; sort: ExerciseSort; onSort: (s: ExerciseSort) => void } = $props();
</script>

<input class="input search" type="search" placeholder="Search exercises" aria-label="Search exercises" bind:value={search} />
<div class="seg" role="group" aria-label="Order">
  {#each SORTS as s (s.id)}
    <button class:on={sort === s.id} aria-pressed={sort === s.id} onclick={() => onSort(s.id)}>{s.label}</button>
  {/each}
</div>

<style>
  .search {
    margin-bottom: 10px;
  }
  .seg {
    margin-bottom: 12px;
  }
</style>
