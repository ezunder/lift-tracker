<script lang="ts">
  import type { Routine } from '../lib/types.ts';
  import RoutineList from './RoutineList.svelte';
  import ScreenHeader from './ScreenHeader.svelte';

  let { routines, onStart }: { routines: Routine[]; onStart: (r: Routine) => void } = $props();
</script>

<div class="screen">
  <ScreenHeader title="ALL ROUTINES" />
  <RoutineList {routines} {onStart} />
  <p class="hint center">Choose which routines appear on the home screen in Settings, under Routines.</p>
</div>

<style>
  .center {
    text-align: center;
  }
</style>
