<script lang="ts">
  // The three lines at the end of a row, for dragging it up or down. See dragList.svelte.ts.
  import { onDestroy } from 'svelte';
  import type { DragList } from '../lib/dragList.svelte.ts';

  let { drag, index, count, name }: { drag: DragList; index: number; count: number; name: string } = $props();

  // The screen can close in the middle of a drag.
  onDestroy(() => {
    if (drag.from === index) drag.stop();
  });
</script>

<button
  class="handle"
  type="button"
  data-drag-handle
  aria-label="Move {name}: drag, or use the up and down arrow keys"
  onpointerdown={(e) => drag.start(e, index)}
  onpointermove={(e) => drag.move(e)}
  onpointerup={(e) => drag.end(e)}
  onpointercancel={(e) => drag.cancel(e)}
  onkeydown={(e) => drag.key(e, index, count)}
  oncontextmenu={(e) => e.preventDefault()}
>
  <svg viewBox="0 0 20 14" aria-hidden="true"><path d="M1 2h18M1 7h18M1 12h18" /></svg>
</button>

<style>
  .handle {
    align-self: stretch;
    flex: none;
    display: flex;
    align-items: center;
    padding: 0 16px 0 14px;
    background: none;
    border: none;
    cursor: grab;
    touch-action: none; /* drags the row instead of scrolling */
    -webkit-touch-callout: none;
  }
  svg {
    width: 20px;
    fill: none;
    stroke: var(--muted);
    stroke-width: 2;
    stroke-linecap: round;
  }
</style>
