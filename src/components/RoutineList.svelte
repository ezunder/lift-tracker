<script lang="ts">
  import { routineStatuses, type RoutineStatus } from '../lib/history.ts';
  import type { Routine } from '../lib/types.ts';

  let { routines, disabled = false, onStart }: { routines: Routine[]; disabled?: boolean; onStart: (r: Routine) => void } = $props();

  let statuses = $state(new Map<number, RoutineStatus>());

  $effect(() => {
    const rs = routines;
    routineStatuses(rs).then((m) => (statuses = m));
  });

  function dateParts(s: RoutineStatus | undefined): { big: string; small: string } {
    if (!s?.lastDone) return { big: 'NEW', small: '' };
    const d = new Date(s.lastDone);
    return {
      big: `${d.getMonth() + 1}/${d.getDate()}`,
      small: s.unfinished ? 'partial' : `'${String(d.getFullYear()).slice(2)}`,
    };
  }
</script>

{#each routines as r (r.id)}
  {@const p = dateParts(statuses.get(r.id!))}
  <div class="routine-row">
    <div class="routine-date" class:partial={p.small === 'partial'}>
      <span>{p.big}</span>{p.small}
    </div>
    <button class="routine-btn" onclick={() => onStart(r)} {disabled}>{r.name}</button>
  </div>
{/each}

<style>
  .routine-row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 12px;
  }
  .routine-date {
    min-width: 48px;
    text-align: center;
    font-size: 0.7rem;
    line-height: 1.15;
    font-weight: 800;
    color: var(--dim);
  }
  .routine-date span {
    display: block;
    font-size: 1rem;
    color: var(--cyan);
  }
  .routine-date.partial {
    color: var(--gold);
  }
  .routine-btn {
    flex: 1;
    background: var(--blue);
    color: #fff;
    border: none;
    border-radius: 12px;
    padding: 18px 12px;
    font-size: 1.25rem;
    font-weight: 700;
  }
</style>
