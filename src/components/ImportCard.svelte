<script lang="ts">
  // The start screen of an empty app: start with the basic exercises, or bring in a file.
  import { parseBackup, restoreBackup } from '../lib/backup.ts';
  import { applyUpdate, parseExerciseUpdate, planUpdate } from '../lib/exerciseUpdate.ts';
  import { DATA_FILE_ACCEPT, pickFile, saveFile } from '../lib/files.ts';
  import { applyMerge, planMerge } from '../lib/importMerge.ts';
  import { goBack, openLayer } from '../lib/nav.svelte.ts';
  import { forgetCode, setup } from '../lib/setup.svelte.ts';
  import { phone } from '../lib/install.svelte.ts';
  import DiagramChoice from './DiagramChoice.svelte';
  import FriendSetup from './FriendSetup.svelte';

  let { onImported }: { onImported: () => void } = $props();

  let busy = $state(false);
  let error = $state('');
  /** The step for spreadsheets: get the template, or choose a file. */
  let excel = $state(false);
  let templateSaved = $state(false);
  /** The step for putting in a setup code. */
  let coding = $state(false);
  let started = $state(false);
  let result = $state<{ lines: string[]; warnings: string[] } | null>(null);

  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

  async function run(action: () => Promise<void>) {
    if (busy) return;
    busy = true;
    error = '';
    try {
      await action();
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  const start = () =>
    run(async () => {
      const { addStarter } = await import('../lib/starter.ts');
      await addStarter();
      onImported();
    });

  const openShared = () =>
    run(async () => {
      const file = await pickFile(DATA_FILE_ACCEPT);
      if (!file) return;
      const r = await applyUpdate(await planUpdate(parseExerciseUpdate(await file.text())), { replacePictures: true });
      if (!r.added) throw new Error('No exercises were found in this file.');
      result = { lines: [plural(r.added, 'exercise'), plural(r.pictures, 'exercise picture'), ...(r.victory ? [plural(r.victory, 'end-of-workout picture')] : [])], warnings: [] };
    });

  const restore = () =>
    run(async () => {
      const file = await pickFile(DATA_FILE_ACCEPT);
      if (!file) return;
      await restoreBackup(parseBackup(await file.text()));
      onImported();
    });

  function openCode() {
    error = '';
    coding = true;
    openLayer(() => (coding = false));
  }

  async function gotEverything() {
    setup.code = null;
    if (coding) await goBack();
    onImported();
  }

  function otherWays() {
    forgetCode();
    setup.code = null;
  }

  function openExcel() {
    error = '';
    templateSaved = false;
    excel = true;
    openLayer(() => {
      excel = false;
      error = '';
    });
  }

  const getTemplate = () =>
    run(async () => {
      const { templateWorkbook } = await import('../lib/exportSheet.ts');
      templateSaved = (await saveFile(templateWorkbook(), 'lift-tracker-template.xlsx')) !== 'cancelled';
    });

  const openSpreadsheet = () =>
    run(async () => {
      const file = await pickFile('.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      if (!file) return;
      // The spreadsheet library is large, so it's loaded only when needed.
      const { parseWorkbook } = await import('../lib/importSheet.ts');
      const parsed = parseWorkbook(await file.arrayBuffer());
      if (parsed.exercises.length === 0) throw new Error('No exercises were found in this file.');
      const r = await applyMerge(await planMerge(parsed));
      result = {
        lines: [plural(r.exercisesAdded, 'exercise'), plural(r.routinesAdded, 'routine'), ...(r.workouts ? [`${plural(r.workouts, 'past workout')}, with ${plural(r.sets, 'set')}`] : [])],
        warnings: parsed.warnings,
      };
      await goBack();
    });
</script>

<div class="card">
  {#if result}
    <h2>Import complete</h2>
    <ul>
      {#each result.lines as line (line)}<li>{line}</li>{/each}
    </ul>
    {#if result.warnings.length}
      <h3>Worth checking</h3>
      <ul class="warnings">
        {#each result.warnings as w, i (i)}<li>{w}</li>{/each}
      </ul>
    {/if}
    <button class="btn btn-primary btn-wide" onclick={onImported}>Continue</button>
  {:else if coding}
    <button class="back" onclick={goBack}><span aria-hidden="true">‹</span> Back</button>
    <h2>Setup code</h2>
    <p class="muted">Paste the link or code your friend sent you, to get their exercises, pictures and routines.</p>
    <FriendSetup onDone={gotEverything} />
  {:else if setup.code}
    <h2>Welcome!</h2>
    {#if !started}<p class="muted">Your friend’s exercises, pictures and routines are ready for you.</p>
      <DiagramChoice pictures />{/if}
    <FriendSetup code={setup.code} bind:started onDone={gotEverything} />
    {#if !started}<button class="other" onclick={otherWays}>Start another way</button>{/if}
  {:else if excel}
    <button class="back" onclick={goBack}><span aria-hidden="true">‹</span> Back</button>
    <h2>Excel spreadsheet</h2>
    <p class="muted">Add your own exercises, routines and past workouts from an Excel file (.xlsx).</p>
    <h3>1. Get the template</h3>
    <p class="muted">Fill it in with Excel or Google Sheets. It explains each column.</p>
    <button class="btn btn-wide" onclick={getTemplate} disabled={busy}>Download template</button>
    {#if templateSaved}<p class="saved" role="status">Template saved ✓</p>{/if}
    <h3>2. Open your filled-in file</h3>
    <button class="btn btn-primary btn-wide" onclick={openSpreadsheet} disabled={busy}>Choose file</button>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  {:else}
    <h2>Welcome!</h2>
    <p class="muted">Keep track of your workouts on this phone.</p>
    {#if phone === 'iphone'}
      <!-- An iPhone doesn't pass on the code from a setup link, so it's pasted right here. -->
      {#if !started}<DiagramChoice pictures />{/if}
      <div class="friend">
        {#if !started}<p><b>Did a friend send you a link?</b> Paste the link or its code to get their exercises, pictures and routines.</p>{/if}
        <FriendSetup bind:started onDone={gotEverything} />
      </div>
    {:else}
      <DiagramChoice />
    {/if}
    {#if !started}
      {#if phone === 'iphone'}<h3>No link?</h3>{/if}
      <button class="btn btn-wide start" class:btn-primary={phone !== 'iphone'} onclick={start} disabled={busy}>Start with basic exercises</button>
      <p class="muted small">6 exercises and a Full Body routine. You can change or delete them later.</p>
      <div class="files">
        <h3>Already have a {phone === 'iphone' ? '' : 'code or '}file?</h3>
        {#if phone !== 'iphone'}<button class="btn btn-wide" onclick={openCode} disabled={busy}>Setup code from a friend</button>{/if}
        <button class="btn btn-wide" onclick={openShared} disabled={busy}>Exercise file from a friend</button>
        <button class="btn btn-wide" onclick={restore} disabled={busy}>Backup from another phone</button>
        <button class="btn btn-wide" onclick={openExcel} disabled={busy}>Excel spreadsheet</button>
      </div>
    {/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    {#if !started}<p class="muted small">New here? Tap Help above.</p>{/if}
  {/if}
</div>

<style>
  .friend {
    margin: 0 0 16px;
    padding: 12px;
    border: 1px solid var(--info-line);
    border-radius: 10px;
    background: var(--info-bg);
  }
  .friend p {
    margin: 0 0 10px;
  }
  .card {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 18px;
  }
  h2 {
    margin: 0 0 8px;
    font-size: 1.25rem;
  }
  h3 {
    margin: 22px 0 6px;
    font-size: 1rem;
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
  .start {
    margin-top: 4px;
    padding: 16px 12px;
    font-size: 1.1rem;
    font-weight: 700;
  }
  .small {
    margin: 10px 0 0;
    font-size: 0.88rem;
    text-align: center;
  }
  .files {
    margin: 22px 0 18px;
    padding-top: 16px;
    border-top: 1px solid var(--line);
  }
  .files h3 {
    margin-top: 0;
  }
  .files .btn {
    margin-top: 8px;
  }
  .other {
    display: block;
    margin: 14px auto 0;
    padding: 8px;
    background: none;
    border: none;
    color: var(--muted);
    font-size: 0.88rem;
    text-decoration: underline;
  }
  .back {
    margin: -8px 0 4px;
    padding: 8px 8px 8px 0;
    background: none;
    border: none;
    color: var(--blue);
    font-weight: 600;
  }
  .saved {
    margin: 8px 0 0;
    color: var(--ok-text);
    font-size: 0.9rem;
    text-align: center;
  }
  .error {
    color: var(--red);
    margin: 10px 0 0;
  }
</style>
