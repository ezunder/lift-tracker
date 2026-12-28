<script lang="ts">
  import { applyMerge, planMerge, type ImportResult } from '../lib/importMerge.ts';
  import { parseBackup, restoreBackup } from '../lib/backup.ts';
  import { DATA_FILE_ACCEPT, pickFile, saveFile } from '../lib/files.ts';

  let { onImported }: { onImported: () => void } = $props();

  let busy = $state(false);
  let error = $state('');
  let result = $state<ImportResult | null>(null);
  let warnings = $state<string[]>([]);

  async function getTemplate() {
    const { templateWorkbook } = await import('../lib/exportSheet.ts');
    await saveFile(templateWorkbook(), 'lift-tracker-template.xlsx');
  }

  async function restore() {
    const file = await pickFile(DATA_FILE_ACCEPT);
    if (!file) return;
    busy = true;
    error = '';
    try {
      await restoreBackup(parseBackup(await file.text()));
      onImported();
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function pick(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    busy = true;
    error = '';
    try {
      // The spreadsheet library is large, so it's loaded only when needed.
      const { parseWorkbook } = await import('../lib/importSheet.ts');
      const parsed = parseWorkbook(await file.arrayBuffer());
      if (parsed.exercises.length === 0) throw new Error('No exercises were found in this file.');
      result = await applyMerge(await planMerge(parsed));
      warnings = parsed.warnings;
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }
</script>

<div class="card">
  {#if result}
    <h2>Import complete</h2>
    <ul>
      <li>{result.exercisesAdded} exercises</li>
      <li>{result.routinesAdded} routines</li>
      <li>{result.workouts} past workouts, with {result.sets} sets</li>
    </ul>
    {#if warnings.length}
      <h3>Worth checking</h3>
      <ul class="warnings">
        {#each warnings as w, i (i)}<li>{w}</li>{/each}
      </ul>
    {/if}
    <button class="btn btn-primary btn-wide" onclick={onImported}>Continue</button>
  {:else}
    <h2>Import your spreadsheet</h2>
    <p class="muted">
      Choose an Excel file (.xlsx) with Exercises, Routines and Logs tabs, or fill in the blank template. Your data stays on this device.
      New here? Tap Help above.
    </p>
    <label class="btn btn-primary btn-wide file">
      {busy ? 'Importing…' : 'Choose file'}
      <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onchange={pick} disabled={busy} />
    </label>
    <button class="btn btn-wide restore" onclick={getTemplate} disabled={busy}>Get a blank template</button>
    <button class="btn btn-wide restore" onclick={restore} disabled={busy}>Restore a backup file instead</button>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  {/if}
</div>

<style>
  .card {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 18px;
  }
  h2 {
    margin: 0 0 8px;
    font-size: 1.2rem;
  }
  h3 {
    margin: 14px 0 6px;
    font-size: 1rem;
    color: var(--gold);
  }
  ul {
    margin: 6px 0 16px;
    padding-left: 20px;
    line-height: 1.6;
  }
  .warnings {
    font-size: 0.9rem;
    color: var(--text-2);
  }
  .file {
    display: block;
    text-align: center;
    margin-top: 12px;
  }
  .file input {
    display: none;
  }
  .restore {
    margin-top: 10px;
  }
  .error {
    color: var(--red);
    margin: 10px 0 0;
  }
</style>
