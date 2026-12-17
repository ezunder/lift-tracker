<script lang="ts">
  import { answer, dialog } from '../lib/dialog.svelte.ts';

  let okButton = $state<HTMLButtonElement>();

  $effect(() => {
    if (dialog.open) okButton?.focus({ preventScroll: true });
  });

  function onKey(e: KeyboardEvent) {
    if (!dialog.open) return;
    if (e.key === 'Escape') answer(false);
  }
</script>

<svelte:window onkeydown={onKey} />

{#if dialog.open}
  {@const d = dialog.open}
  <!-- Tapping outside the box backs out, like Cancel. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="backdrop" onclick={(e) => e.target === e.currentTarget && answer(false)}>
    <div class="box" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby={d.message ? 'dlg-msg' : undefined}>
      <h2 id="dlg-title">{d.title}</h2>
      {#if d.message}<p id="dlg-msg">{d.message}</p>{/if}
      <div class="buttons">
        {#if d.cancel}
          <button class="btn" onclick={() => answer(false)}>{d.cancel}</button>
        {/if}
        <button bind:this={okButton} class="btn" class:btn-primary={!d.danger} class:red={d.danger} onclick={() => answer(true)}>{d.ok}</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    background: rgba(0, 0, 0, 0.6);
    animation: fade 0.15s ease-out;
  }
  .box {
    width: 100%;
    max-width: 340px;
    background: var(--panel);
    border: 1px solid var(--line-2);
    border-radius: 16px;
    padding: 22px 18px 16px;
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.45);
    animation: pop 0.15s ease-out;
  }
  h2 {
    margin: 0 0 8px;
    font-size: 1.2rem;
    font-weight: 700;
    text-align: center;
  }
  p {
    margin: 0;
    color: var(--text-2);
    font-size: 0.95rem;
    line-height: 1.4;
    text-align: center;
    white-space: pre-line;
  }
  .buttons {
    display: flex;
    gap: 10px;
    margin-top: 20px;
  }
  .buttons .btn {
    flex: 1;
    padding: 13px 8px;
    font-size: 1rem;
  }
  .red {
    background: #d9363e;
    border-color: #d9363e;
    color: #fff;
  }
  .red:active {
    background: #b82d34;
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.94);
    }
  }
</style>
