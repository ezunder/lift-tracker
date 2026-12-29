<script lang="ts">
  import ScreenHeader from './ScreenHeader.svelte';
  import { confirmBig } from '../lib/bigNumber.ts';
  import { ask, askDiscard, dialog, tell } from '../lib/dialog.svelte.ts';
  import { onMount, untrack } from 'svelte';
  import { closeOnEnter } from '../lib/dom.ts';
  import { saveEntry } from '../lib/edit.ts';
  import { fmtDateTime, fmtNum } from '../lib/format.ts';
  import { getSessions, type Session } from '../lib/history.ts';
  import { NOTE_MAX } from '../lib/notes.ts';
  import { setLeaveGuard } from '../lib/nav.svelte.ts';
  import { prefs } from '../lib/prefs.svelte.ts';
  import { fmtWeight, savedWeight } from '../lib/weight.ts';
  import type { Exercise, SetValues } from '../lib/types.ts';

  let { exercise, session, onClose }: { exercise: Exercise; session: Session; onClose: (changed: boolean) => void } = $props();

  // The editor works on a copy taken when it opens.
  const original = untrack(() => JSON.stringify(session.sets));
  let sets = $state<SetValues[]>(JSON.parse(original));
  const hadSets = untrack(() => session.sets.length > 0);
  const oldNote = untrack(() => ({ text: session.note?.text ?? '', remind: session.note?.remind ?? true }));
  let text = $state(oldNote.text);
  let remind = $state(oldNote.remind);
  let busy = $state(false);

  const dirty = $derived(JSON.stringify(sets) !== original || text.trim() !== oldNote.text || (!!text.trim() && remind !== oldNote.remind));
  const weighted = $derived(exercise.usesWeight !== false);
  const unit = $derived(exercise.measure === 'seconds' ? 'Seconds' : 'Reps');

  /** Sets from other days, to notice an unusually big number. */
  let otherSets: SetValues[] = [];
  onMount(() => {
    getSessions(exercise.id!).then((all) => (otherSets = all.filter((s) => s.at !== session.at).flatMap((s) => s.sets)));
  });

  onMount(() => setLeaveGuard(() => !dirty || askDiscard()));

  async function setValue(e: Event & { currentTarget: HTMLInputElement }, i: number, key: 'weight' | 'reps') {
    const input = e.currentTarget;
    const typed = parseFloat(input.value);
    if (Number.isFinite(typed) && typed >= 0) {
      const v = key === 'reps' ? Math.round(typed) : savedWeight(typed);
      if (await confirmBig(v, key, exercise, [...otherSets, ...session.sets], sets)) sets[i][key] = v;
    }
    // Show what will be saved, which may be rounded, or unchanged if the number wasn't used.
    input.value = key === 'weight' ? fmtWeight(sets[i].weight) : fmtNum(sets[i].reps);
  }

  function addSet() {
    const last = sets[sets.length - 1];
    sets.push({ weight: last?.weight ?? 0, reps: last?.reps ?? exercise.defaultReps[0] ?? 10 });
  }

  async function save() {
    // Not while a number is being asked about: it isn't in the sets yet.
    if (dialog.open) return;
    // Nothing left of a day that only had a note.
    if (sets.length === 0 && !text.trim()) return remove();
    busy = true;
    try {
      await saveEntry(session.workoutId, exercise.id!, session.at, $state.snapshot(sets) as SetValues[], { text, remind });
      onClose(true);
    } catch (err) {
      tell("Couldn't save", String(err instanceof Error ? err.message : err));
      busy = false;
    }
  }

  async function cancel() {
    if (dirty && !(await askDiscard())) return;
    onClose(false);
  }

  async function remove() {
    if (!(await ask({ title: 'Delete this entry?', message: `${exercise.name} from ${fmtDateTime(session.at)}${session.note ? ', with its note' : ''}. This can't be undone.`, ok: 'Delete', danger: true }))) return;
    busy = true;
    await saveEntry(session.workoutId, exercise.id!, session.at, [], { text: '', remind: false });
    onClose(true);
  }
</script>

<div class="screen">
  <ScreenHeader title="EDIT ENTRY" backLabel="Back" onBack={cancel} />
  <h1 class="heading">{exercise.name}</h1>
  <div class="when">{fmtDateTime(session.at)}</div>

  <section class="entry">
    {#if sets.length === 0}<p class="none">No sets recorded</p>{:else}
    <div class="row head" class:no-weight={!weighted}><span>Set</span>{#if weighted}<span>Weight ({prefs.weightUnit})</span>{/if}<span>{unit}</span></div>
    {#each sets as s, i (i)}
      <div class="row" class:no-weight={!weighted}>
        <span class="num">{i + 1}</span>
        {#if weighted}
        <input
          class="input"
          type="number"
          inputmode="decimal"
          enterkeyhint="done"
          step="0.5"
          min="0"
          value={fmtWeight(s.weight)}
          aria-label="Set {i + 1} weight"
          onkeydown={closeOnEnter}
          onchange={(e) => setValue(e, i, 'weight')}
        />
        {/if}
        <input
          class="input"
          type="number"
          inputmode="numeric"
          enterkeyhint="done"
          min="0"
          value={s.reps}
          aria-label="Set {i + 1} {unit.toLowerCase()}"
          onkeydown={closeOnEnter}
          onchange={(e) => setValue(e, i, 'reps')}
        />
      </div>
    {/each}
    {/if}
    <div class="set-buttons">
      <button class="btn" onclick={addSet}>+ Set</button>
      <button class="btn" onclick={() => sets.pop()} disabled={sets.length <= (hadSets ? 1 : 0)}>− Set</button>
    </div>
  </section>

  <label class="field note">
    <span>Note</span>
    <textarea class="input" bind:value={text} rows="3" maxlength={NOTE_MAX} placeholder="Left shoulder pain"></textarea>
  </label>
  {#if text.trim()}
    <label class="remind"><input type="checkbox" bind:checked={remind} /> Remind me next time</label>
  {/if}

  <div class="actions">
    <button class="btn" onclick={cancel}>Cancel</button>
    <button class="btn btn-primary" onclick={save} disabled={busy || !dirty}>Save</button>
  </div>

  <div class="danger-zone">
    <button class="btn btn-wide btn-danger" onclick={remove} disabled={busy}>Delete this entry</button>
  </div>
</div>

<style>
  .heading {
    font-size: 1.5rem;
    color: var(--green-text);
    text-align: center;
    margin: 4px 0 2px;
  }
  .when {
    color: var(--cyan);
    font-size: 0.85rem;
    text-align: center;
    margin-bottom: 14px;
  }
  .entry {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 12px;
  }
  .row {
    display: grid;
    grid-template-columns: 34px minmax(0, 1fr) minmax(0, 1fr);
    gap: 8px;
    align-items: center;
    margin-bottom: 6px;
  }
  .row.no-weight {
    grid-template-columns: 34px minmax(0, 1fr);
  }
  .row.head {
    font-size: 0.75rem;
    color: var(--dim);
    text-align: center;
  }
  .row .input {
    text-align: center;
    padding: 8px;
    font-weight: 700;
    color: var(--number);
  }
  .num {
    text-align: center;
    color: var(--cyan);
    font-weight: 800;
  }
  .none {
    margin: 4px 0 10px;
    text-align: center;
    color: var(--muted);
  }
  .note {
    display: block;
    margin-top: 16px;
  }
  .note textarea {
    resize: vertical;
    font-family: inherit;
  }
  .remind {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 0 4px;
  }
  .remind input {
    width: 22px;
    height: 22px;
    accent-color: var(--note);
  }
  .set-buttons {
    display: flex;
    gap: 8px;
    margin-top: 6px;
  }
  .set-buttons .btn {
    flex: 1;
    padding: 8px;
  }
</style>
