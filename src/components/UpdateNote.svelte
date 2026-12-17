<script lang="ts">
  import { applyUpdate, update } from '../lib/update.svelte.ts';

  let updating = $state(false);

  async function go() {
    updating = true;
    await applyUpdate();
  }
</script>

{#if update.ready}
  <div class="update" role="status">
    <div class="u-text">
      <div class="u-title">✨ A new version is ready</div>
      <div class="u-sub">Your data stays as it is.</div>
    </div>
    <button class="btn btn-primary" onclick={go} disabled={updating}>{updating ? 'Updating…' : 'Update'}</button>
  </div>
{/if}

<style>
  .update {
    display: flex;
    align-items: center;
    gap: 12px;
    background: var(--info-bg);
    border: 1px solid var(--info-line);
    border-radius: 12px;
    padding: 12px 14px;
    margin-bottom: 8px;
  }
  .u-text {
    flex: 1;
  }
  .u-title {
    font-size: 15px;
    font-weight: 700;
  }
  .u-sub {
    color: var(--text-2);
    font-size: 13px;
    margin-top: 2px;
  }
  .update .btn {
    padding: 9px 16px;
  }
</style>
