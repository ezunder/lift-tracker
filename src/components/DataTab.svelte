<script lang="ts">
  import { ask } from '../lib/dialog.svelte.ts';
  import { onMount } from 'svelte';
  import {
    autoBackup,
    countBackup,
    hasPictures,
    lastSavedCopy,
    listAutoBackups,
    parseBackup,
    readAutoBackup,
    restoreBackup,
    saveBackupCopy,
    type AutoBackup,
    type BackupFile,
  } from '../lib/backup.ts';
  import { fileStamp } from '../lib/backup.ts';
  import { DATA_FILE_ACCEPT, pickFile, saveFile } from '../lib/files.ts';
  import { fmtDate, fmtDateTime } from '../lib/format.ts';
  import { applyMerge, planMerge, type MergePlan } from '../lib/importMerge.ts';
  import { AI_PROMPT } from '../lib/aiPrompt.ts';
  import { applyUpdate, parseExerciseUpdate, parsePasted, planUpdate, type UpdatePlan } from '../lib/exerciseUpdate.ts';
  import { loadPrefs } from '../lib/prefs.svelte.ts';
  import FriendSetup from './FriendSetup.svelte';

  let { onChanged }: { onChanged: () => Promise<void> } = $props();

  let busy = $state(false);
  let message = $state('');
  let error = $state('');
  let lastSaved = $state<number | undefined>();
  let autos = $state<AutoBackup[]>([]);
  let plan = $state<MergePlan | null>(null);
  // Raw: the plan carries pictures, and the database can't store state proxies.
  let update = $state.raw<UpdatePlan | null>(null);
  let replacePictures = $state(true);
  let pasted = $state('');
  let copied = $state(false);
  /** Changes to start the setup code card over. */
  let setups = $state(0);
  /** Shows the instructions to copy by hand, where the browser won't. */
  let showPrompt = $state(false);
  let storage = $state<{ used: number; persisted: boolean } | null>(null);

  async function refresh() {
    lastSaved = await lastSavedCopy();
    autos = await listAutoBackups();
    const est = await navigator.storage?.estimate?.();
    const persisted = (await navigator.storage?.persisted?.()) ?? false;
    if (est?.usage != null) storage = { used: est.usage, persisted };
  }

  onMount(refresh);

  /** Runs an action with a busy state and a message or error at the end. */
  async function run(action: () => Promise<string | void>) {
    if (busy) return;
    busy = true;
    message = '';
    error = '';
    try {
      const m = await action();
      if (m) message = m;
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
      await refresh();
      // What happened shows at the top.
      if (message || error) scrollTo(0, 0);
    }
  }

  const counts = (b: BackupFile) => {
    const c = countBackup(b);
    const data = `${c.exercises} exercises, ${c.routines} routines and ${c.workouts} workouts`;
    return hasPictures(b) ? `${data}, plus ${c.photos} exercise photos and ${c.victory} end-of-workout pictures` : `${data}, without pictures`;
  };

  async function confirmAndRestore(b: BackupFile, fromFile = false) {
    if (!(await ask({ title: 'Restore this backup?', message: `Everything in the app is replaced with the backup from ${fmtDateTime(b.createdAt)}.\n\nIt has ${counts(b)}. ${hasPictures(b) ? "The phone's pictures are replaced with the backup's." : 'Pictures already on this phone are kept.'} The app's current data is saved as an automatic backup first.`, ok: 'Restore', danger: true }))) return;
    await autoBackup('Before restoring a backup');
    await restoreBackup(b, { fromFile });
    await loadPrefs();
    await onChanged();
    return `Restored the backup from ${fmtDateTime(b.createdAt)}.`;
  }

  const saveCopy = () => run(async () => ((await saveBackupCopy()) ? 'Backup file saved.' : undefined));
  const saveFull = () => run(async () => ((await saveBackupCopy(undefined, { pictures: true })) ? 'Full backup saved, with pictures.' : undefined));

  const restoreFromFile = () =>
    run(async () => {
      const file = await pickFile(DATA_FILE_ACCEPT);
      if (!file) return;
      return confirmAndRestore(parseBackup(await file.text()), true);
    });

  const exportCsv = () =>
    run(async () => {
      const { exportLogCsv } = await import('../lib/exportCsv.ts');
      const result = await saveFile(await exportLogCsv(), `lift-tracker-log-${fileStamp(Date.now())}.csv`);
      return result === 'cancelled' ? undefined : 'Workout log saved.';
    });

  const exportExcel = () =>
    run(async () => {
      const { exportWorkbook } = await import('../lib/exportSheet.ts');
      const result = await saveFile(await exportWorkbook(), `lift-tracker-${fileStamp(Date.now())}.xlsx`);
      return result === 'cancelled' ? undefined : 'Spreadsheet saved. Pictures aren\'t included; save a picture pack for those.';
    });

  const getTemplate = () =>
    run(async () => {
      const { templateWorkbook } = await import('../lib/exportSheet.ts');
      const result = await saveFile(templateWorkbook(), 'lift-tracker-template.xlsx');
      return result === 'cancelled' ? undefined : 'Blank template saved.';
    });

  const importExcel = () =>
    run(async () => {
      const file = await pickFile('.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      if (!file) return;
      const { parseWorkbook } = await import('../lib/importSheet.ts');
      plan = await planMerge(parseWorkbook(await file.arrayBuffer()));
      scrollTo(0, 0);
    });

  const applyImport = () =>
    run(async () => {
      if (!plan) return;
      await autoBackup('Before importing a spreadsheet');
      const r = await applyMerge($state.snapshot(plan) as MergePlan);
      plan = null;
      await onChanged();
      const parts = [
        r.exercisesAdded && plural(r.exercisesAdded, 'new exercise'),
        r.exercisesUpdated && plural(r.exercisesUpdated, 'updated exercise'),
        r.routinesAdded && plural(r.routinesAdded, 'new routine'),
        r.routinesUpdated && plural(r.routinesUpdated, 'updated routine'),
        r.sets && `${plural(r.sets, 'set')} in ${plural(r.workouts, 'workout')}`,
      ].filter(Boolean);
      return `Imported ${parts.join(', ')}.`;
    });

  const openUpdate = () =>
    run(async () => {
      const file = await pickFile(DATA_FILE_ACCEPT);
      if (!file) return;
      replacePictures = true;
      update = await planUpdate(parseExerciseUpdate(await file.text()));
      scrollTo(0, 0);
    });

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(AI_PROMPT);
      copied = true;
      setTimeout(() => (copied = false), 4000);
    } catch {
      showPrompt = true;
    }
  }

  const checkPasted = () =>
    run(async () => {
      try {
        update = await planUpdate(parsePasted(pasted));
        plan = null;
      } finally {
        // The preview, or what went wrong, is at the top.
        scrollTo(0, 0);
      }
    });

  const applyExerciseUpdate = () =>
    run(async () => {
      if (!update) return;
      await autoBackup('Before updating exercises');
      const r = await applyUpdate(update, { replacePictures });
      update = null;
      pasted = '';
      await onChanged();
      const parts = [r.updated && plural(r.updated, 'updated exercise'), r.added && plural(r.added, 'new exercise'), r.removed && plural(r.removed, 'removed exercise'), r.pictures && plural(r.pictures, 'new picture'), r.victory && plural(r.victory, 'new end-of-workout picture')].filter(Boolean);
      return `Done: ${parts.join(', ')}.`;
    });

  const restoreAuto = (a: AutoBackup) => run(async () => confirmAndRestore(await readAutoBackup(a)));
  const saveAuto = (a: AutoBackup) => run(async () => ((await saveBackupCopy(await readAutoBackup(a))) ? 'Backup file saved.' : undefined));

  const nothingToImport = $derived(
    plan != null &&
      plan.exercises.add.length + plan.exercises.update.length + plan.routines.add.length + plan.routines.update.length + plan.logs.add.length === 0,
  );

  function names(list: { name: string }[]): string {
    const shown = list.slice(0, 6).map((x) => x.name).join(', ');
    return list.length > 6 ? `${shown} and ${list.length - 6} more` : shown;
  }

  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const mb = (bytes: number) => (bytes / 1_048_576).toFixed(1);
</script>

<div class="screen tab">
  {#if message}<p class="message" role="status">{message}</p>{/if}
  {#if error}<p class="error" role="alert">{error}</p>{/if}

  {#if plan}
    <section class="settings-card preview">
      <h2>Import preview</h2>
      {#if nothingToImport}
        <p>Everything in this file is already in the app.</p>
      {:else}
        <ul>
          <li>
            <b>Exercises:</b>
            {plan.exercises.add.length} new, {plan.exercises.update.length} updated, {plan.exercises.unchanged} unchanged
            {#if plan.exercises.add.length}<div class="names">New: {names(plan.exercises.add)}</div>{/if}
            {#if plan.exercises.update.length}<div class="names">Updated: {names(plan.exercises.update)}</div>{/if}
          </li>
          <li>
            <b>Routines:</b>
            {plan.routines.add.length} new, {plan.routines.update.length} updated, {plan.routines.unchanged} unchanged
            {#if plan.routines.add.length}<div class="names">New: {names(plan.routines.add)}</div>{/if}
            {#if plan.routines.update.length}<div class="names">Updated: {names(plan.routines.update)}</div>{/if}
          </li>
          <li>
            <b>History:</b>
            {plan.logs.addSets} new sets{#if plan.logs.addNotes}, {plan.logs.addNotes} new {plan.logs.addNotes === 1 ? 'note' : 'notes'}{/if}{#if plan.logs.duplicates}; {plan.logs.duplicates} entries already in the app will be skipped{/if}
          </li>
        </ul>
        <p class="hint">Updated exercises and routines take their details from the file. A backup is made automatically first.</p>
      {/if}
      {#if plan.parsed.warnings.length}
        <h3>Worth checking</h3>
        <ul class="warnings">
          {#each plan.parsed.warnings as w, i (i)}<li>{w}</li>{/each}
        </ul>
      {/if}
      <div class="actions">
        <button class="btn" onclick={() => (plan = null)}>Cancel</button>
        {#if !nothingToImport}<button class="btn btn-primary" onclick={applyImport} disabled={busy}>Import</button>{/if}
      </div>
    </section>
  {/if}

  {#if update}
    <section class="settings-card preview">
      <h2>Exercise update</h2>
      {#if update.add.length + update.update.length + update.remove.length === 0}
        <p>None of the exercises in this file are in the app.</p>
      {:else}
        <ul>
          <li>
            <b>Exercises:</b>
            {update.update.length} updated, {update.add.length} new
            {#if update.add.length}<div class="names">New: {update.add.map((c) => c.name).join(', ')}</div>{/if}
            {#if update.update.length && update.update.length <= 6}<div class="names">Updated: {names(update.update.map((u) => u.change))}</div>{/if}
            {#if update.remove.length}<div class="names">Will be removed: {update.remove.map((e) => e.name).join(', ')}</div>{/if}
            {#if update.hide.length}<div class="names">Will be hidden, keeping any history: {update.hide.join(', ')}</div>{/if}
            {#if update.missing.length}<div class="names">Skipped, not in the app: {update.missing.join(', ')}</div>{/if}
          </li>
          <li><b>Pictures:</b> {update.newPictures} new</li>
          {#if update.victory.length}<li><b>End-of-workout pictures:</b> {update.victory.length}. Any already in the app are skipped.</li>{/if}
        </ul>
        {#if update.oldPictures}
          <label class="check"><input type="checkbox" bind:checked={replacePictures} /> <span>Replace the {plural(update.oldPictures, 'picture')} these exercises have now</span></label>
        {/if}
        <p class="hint">These exercises get the new details, which replace any you changed on this phone. History and routines stay as they are. A backup without pictures is made automatically first.</p>
      {/if}
      <div class="actions">
        <button class="btn" onclick={() => (update = null)}>Cancel</button>
        {#if update.add.length + update.update.length + update.remove.length}<button class="btn btn-primary" onclick={applyExerciseUpdate} disabled={busy}>Update</button>{/if}
      </div>
    </section>
  {/if}

  <section class="settings-card">
    <h2>Backup file</h2>
    <p class="muted">Your exercises, routines, workouts and settings, without pictures. Keep it in Files, iCloud or Google Drive in case something happens to this phone.</p>
    <button class="btn btn-primary btn-wide" onclick={saveCopy} disabled={busy}>Save backup file</button>
    <p class="hint">{lastSaved ? `Last saved ${fmtDate(lastSaved, true)}.` : 'No backup file saved yet.'}</p>
    <button class="btn btn-wide" onclick={saveFull} disabled={busy}>Full backup (with pictures)</button>
    <p class="hint">Much larger. Use this one to move to a new phone.</p>
    <button class="btn btn-wide restore" onclick={restoreFromFile} disabled={busy}>Restore from backup file</button>
    <p class="hint">Restoring a backup without pictures keeps the pictures already on this phone.</p>
  </section>

  <section class="folds">
    <details>
      <summary>
        <span class="grow">Automatic backups<span class="what">Undo a mistake</span></span>
        <span class="arrow" aria-hidden="true">▾</span>
      </summary>
      <div class="inside">
      <p class="muted">Made after each workout and before imports or restores, without pictures. The last 10 are kept on this phone.</p>
      {#each autos as a (a.id)}
        <div class="auto">
          <div class="auto-info">
            <div>{fmtDateTime(a.createdAt)}</div>
            <div class="hint">{a.reason} · {a.counts.workouts} workouts, {a.counts.sets} sets</div>
          </div>
          <button class="btn small" onclick={() => saveAuto(a)} disabled={busy}>Save</button>
          <button class="btn small" onclick={() => restoreAuto(a)} disabled={busy}>Restore</button>
        </div>
      {:else}
        <p class="hint">None yet. The first is made after your next workout.</p>
      {/each}
      </div>
    </details>
    <details>
      <summary>
        <span class="grow">Exercises from a friend<span class="what">Setup code or update file</span></span>
        <span class="arrow" aria-hidden="true">▾</span>
      </summary>
      <div class="inside">
      <h3>Setup code</h3>
      <p class="muted">Got a setup link from a friend? Paste it here to get their exercises, pictures and routines. Yours stay as they are.</p>
      {#key setups}
        <FriendSetup
          onDone={async () => {
            await onChanged();
            setups++;
          }}
        />
      {/key}
      <h3>Exercise update</h3>
      <p class="muted">Changes instructions, links and pictures for the exercises in an update file, and adds new ones. History and routines stay as they are.</p>
      <button class="btn btn-wide" onclick={openUpdate} disabled={busy}>Open update file</button>
      </div>
    </details>
    <details>
      <summary>
        <span class="grow">Spreadsheets<span class="what">Export or import, Excel and CSV</span></span>
        <span class="arrow" aria-hidden="true">▾</span>
      </summary>
      <div class="inside">
      <h3>Workout log</h3>
      <p class="muted">Your workout log as a CSV file: one row per set, with the date, routine, exercise, muscle group, weight and reps. Open it in Google Sheets or any other tool for charts.</p>
      <button class="btn btn-wide" onclick={exportCsv} disabled={busy}>Export workout log (CSV)</button>

      <h3>Excel spreadsheet</h3>
      <p class="muted">Exercises, routines and history, in a file you can edit and import back. On a phone it goes to Downloads.</p>
      <div class="row">
        <button class="btn" onclick={exportExcel} disabled={busy}>Export</button>
        <button class="btn" onclick={importExcel} disabled={busy}>Import</button>
      </div>
      <button class="btn btn-wide template" onclick={getTemplate} disabled={busy}>Get a blank template</button>
      <p class="hint">Importing adds new exercises, routines and history, and updates ones with the same name. History already in the app is skipped.</p>
      </div>
    </details>
    <details>
      <summary>
        <span class="grow">Add exercises with AI<span class="what">With Claude, ChatGPT or similar</span></span>
        <span class="arrow" aria-hidden="true">▾</span>
      </summary>
      <div class="inside">
      <p class="muted">Turn a web page into an exercise with Claude, ChatGPT or a similar tool.</p>
      <ol class="steps">
        <li>
          Copy the instructions and paste them into your AI tool, followed by the page's link or text.
          <button class="btn btn-wide" onclick={copyPrompt}>{copied ? 'Copied ✓' : 'Copy instructions for AI'}</button>
          {#if showPrompt}
            <p class="hint">Your browser didn't allow copying. Select this text and copy it yourself.</p>
            <textarea class="input" readonly rows="5" aria-label="Instructions for AI" value={AI_PROMPT} onfocus={(e) => e.currentTarget.select()}></textarea>
          {/if}
        </li>
        <li>
          Copy its whole answer and paste it here.
          <textarea class="input paste" rows="4" bind:value={pasted} aria-label="The AI tool's answer" placeholder="Paste the answer" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
          <button class="btn btn-wide" onclick={checkPasted} disabled={busy || !pasted.trim()}>Check the answer</button>
        </li>
      </ol>
      <p class="hint">You'll see what changes before anything is saved. AI tools make mistakes, so read the exercise before you use it.</p>
      </div>
    </details>
  </section>

  {#if storage}
    <p class="hint center">
      Using {mb(storage.used)} MB on this device.
      {storage.persisted ? 'Protected from automatic clearing.' : 'The browser may clear this data if storage runs low, so keep backup files.'}
    </p>
  {/if}
  <p class="hint center">App version: {fmtDateTime(Date.parse(__VERSION_DATE__))}</p>
</div>

<style>
  .folds {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 14px;
    margin-bottom: 14px;
  }
  details + details {
    border-top: 1px solid var(--line);
  }
  summary {
    display: flex;
    gap: 10px;
    align-items: center;
    padding: 13px 16px;
    font-size: 1.05rem;
    font-weight: 700;
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  .grow {
    flex: 1;
  }
  .what {
    display: block;
    margin-top: 1px;
    color: var(--muted);
    font-size: 0.85rem;
    font-weight: 400;
  }
  .arrow {
    color: var(--blue);
  }
  details[open] .arrow {
    transform: rotate(180deg);
  }
  .inside {
    padding: 0 16px 16px;
  }
  .inside > p.muted {
    font-size: 0.88rem;
    margin: 0 0 12px;
  }
  .inside > h3:first-child {
    margin-top: 0;
  }
  .inside > .btn + .hint {
    margin: 6px 0 0;
  }
  .inside > .btn + h3 {
    margin-top: 22px;
  }
  .template {
    margin-top: 8px;
  }
  .steps {
    margin: 10px 0;
    padding-left: 20px;
    line-height: 1.5;
  }
  .steps li + li {
    margin-top: 14px;
  }
  .steps .btn {
    margin-top: 8px;
  }
  .steps .paste {
    margin-top: 8px;
    min-height: 90px;
    font-size: 0.9rem;
  }
  .restore {
    margin-top: 14px;
  }
  h3 {
    font-size: 0.95rem;
    color: var(--gold);
    margin: 12px 0 4px;
  }
  .settings-card > .btn + .hint {
    margin: 6px 0 12px;
  }
  .row {
    display: flex;
    gap: 8px;
  }
  .row .btn {
    flex: 1;
  }
  .message {
    background: var(--ok-bg);
    border: 1px solid var(--ok-line);
    color: var(--ok-text);
    border-radius: 10px;
    padding: 10px 12px;
  }
  .error {
    background: var(--err-bg);
    border: 1px solid var(--err-line);
    border-radius: 10px;
    padding: 10px 12px;
  }
  .preview {
    border-color: var(--info-line);
  }
  .preview ul {
    padding-left: 18px;
    margin: 6px 0;
    line-height: 1.5;
  }
  .check {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    margin: 12px 0;
  }
  .check input {
    width: 20px;
    height: 20px;
    flex: none;
    margin: 1px 0 0;
  }
  .names {
    font-size: 0.82rem;
    color: var(--muted);
  }
  .warnings {
    font-size: 0.85rem;
  }
  .auto {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 0;
    border-top: 1px solid var(--line-soft);
  }
  .auto-info {
    flex: 1;
    min-width: 0;
    font-size: 0.9rem;
  }
  .auto .hint {
    margin: 0;
  }
  .btn.small {
    padding: 6px 10px;
    font-size: 0.85rem;
  }
  .center {
    text-align: center;
  }
</style>
