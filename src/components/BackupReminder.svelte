<script lang="ts">
  // A nudge on the start screen when no backup file has been saved for a while. The app's data
  // lives only on this phone, and a web app can't save files by itself, so this is the safety net.
  import { onMount } from 'svelte';
  import { lastSavedCopy, picturesUnsaved, saveBackupCopy } from '../lib/backup.ts';
  import { savePicturePack } from '../lib/pictures.ts';
  import { db, getKV, setKV } from '../lib/db.ts';
  import { tell } from '../lib/dialog.svelte.ts';

  const DAY = 24 * 60 * 60 * 1000;
  /** Remind when the last backup file is older than this. */
  const DUE_AFTER = 14 * DAY;
  /** "Not now" hides the reminder for this long. */
  const SNOOZE = 7 * DAY;

  let lastSaved = $state<number | undefined>();
  /** Which reminder is showing, if any. Only one at a time. */
  let show = $state<'backup' | 'pictures' | null>(null);
  let saving = $state(false);

  onMount(async () => {
    const [workouts, saved, snoozedUntil, picSnoozedUntil, unsavedPictures] = await Promise.all([
      db.workouts.count(),
      lastSavedCopy(),
      getKV<number>('backupReminderSnoozedUntil'),
      getKV<number>('pictureReminderSnoozedUntil'),
      picturesUnsaved(),
    ]);
    lastSaved = saved;
    const snoozed = (until: number | undefined) => !!until && until > Date.now();
    const due = !saved || Date.now() - saved > DUE_AFTER;
    if (workouts > 0 && due && !snoozed(snoozedUntil)) show = 'backup';
    else if (unsavedPictures && !snoozed(picSnoozedUntil)) show = 'pictures';
  });

  function age(ts: number): string {
    const days = Math.floor((Date.now() - ts) / DAY);
    if (days < 14) return `${days} days ago`;
    if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
    return `${Math.floor(days / 30)} months ago`;
  }

  async function save() {
    saving = true;
    try {
      const ok = show === 'pictures' ? await savePicturePack() : await saveBackupCopy();
      if (ok) show = null;
    } catch (err) {
      tell("Couldn't save the backup", String(err instanceof Error ? err.message : err));
    } finally {
      saving = false;
    }
  }

  async function notNow() {
    const key = show === 'pictures' ? 'pictureReminderSnoozedUntil' : 'backupReminderSnoozedUntil';
    show = null;
    await setKV(key, Date.now() + SNOOZE);
  }
</script>

{#if show}
  <div class="reminder" role="status">
    <div class="text">
      {#if show === 'pictures'}
        <div class="r-title">🖼️ New pictures since your last picture pack</div>
        <div class="sub">Backup files don't include pictures. Save a picture pack to keep a copy of them.</div>
      {:else}
        <div class="r-title">💾 {lastSaved ? `Last backup file: ${age(lastSaved)}` : 'No backup file saved yet'}</div>
        <div class="sub">Your workouts are only on this phone. Save a copy to Files, iCloud or Google Drive.</div>
      {/if}
    </div>
    <div class="buttons">
      <button class="btn btn-primary" onclick={save} disabled={saving}>{saving ? 'Saving…' : show === 'pictures' ? 'Save picture pack' : 'Save now'}</button>
      <button class="btn" onclick={notNow}>Not now</button>
    </div>
  </div>
{/if}

<style>
  .reminder {
    background: var(--warn-bg);
    border: 1px solid var(--warn-line);
    border-radius: 12px;
    padding: 12px 14px;
    margin-bottom: 4px;
  }
  .r-title {
    font-size: 0.95rem;
    color: var(--warn-text);
    font-weight: 700;
  }
  .sub {
    color: var(--text-2);
    font-size: 0.85rem;
    margin-top: 3px;
    line-height: 1.35;
  }
  .buttons {
    display: flex;
    gap: 8px;
    margin-top: 10px;
  }
  .buttons .btn {
    flex: 1;
    padding: 9px;
  }
</style>
