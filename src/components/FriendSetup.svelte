<script lang="ts">
  // Gets a friend's exercises, pictures and routines with the code from their setup link. Asks for the code if there isn't one.
  import { phone } from '../lib/install.svelte.ts';
  import info from '../lib/setupInfo.json';
  import { forgetCode, getEverything, readCode, type SetupResult } from '../lib/setup.svelte.ts';

  let { code = null, started = $bindable(false), failed = $bindable(false), onDone }: { code?: string | null; /** Downloading, or done: not the time for other choices. */ started?: boolean; /** The code didn't work. */ failed?: boolean; /** After "Continue". */ onDone: () => void } = $props();

  /** What the download holds: the numbers are written along with setup.bin. */
  const CONTENTS = `${info.exercises} exercises, ${info.pictures} pictures and ${info.routines} routines (${info.mb} MB)`;
  /** Shown with the box for the code. The phone may ask before it lets the app read what was copied. */
  const PASTE_HINT = phone === 'iphone' ? 'If the iPhone asks, tap Paste. ' : '';

  let typed = $state('');
  let busy = $state(false);
  let part = $state(0);
  let error = $state('');
  let result = $state<SetupResult | null>(null);

  const ask = $derived(!code);
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const lines = $derived(
    result
      ? [
          result.exercises && plural(result.exercises, 'exercise'),
          result.pictures && plural(result.pictures, 'exercise picture'),
          result.routines && plural(result.routines, 'routine'),
          result.victory && plural(result.victory, 'end-of-workout picture'),
        ].filter(Boolean)
      : [],
  );

  async function get() {
    if (busy) return;
    error = '';
    if (ask && !typed.trim()) {
      // Nothing typed: use what was copied, if that's a code.
      const copied = await navigator.clipboard?.readText?.().catch(() => '');
      if (busy) return;
      if (copied && readCode(copied)) typed = copied.trim();
      else return void (error = 'Copy the link or code your friend sent you, then paste it in the box above.');
    }
    const use = ask ? readCode(typed) : code;
    if (!use) {
      error = 'That isn’t a full code. Paste the whole link, or the 16 letters and numbers.';
      return;
    }
    busy = started = true;
    part = 0;
    try {
      result = await getEverything(use, (p) => (part = p));
      forgetCode();
    } catch (err) {
      started = false;
      error = err instanceof Error ? err.message : String(err);
      // A lost connection only needs another try.
      if (error.includes('link didn')) failed = true;
    } finally {
      busy = false;
    }
  }
</script>

{#if result}
  <div role="status">
    <h3>{lines.length ? 'All set!' : 'You already have everything'}</h3>
    {#if lines.length}
      <p class="muted">Added to this phone:</p>
      <ul>
        {#each lines as line (line)}<li>{line}</li>{/each}
      </ul>
    {/if}
  </div>
  <button class="btn btn-primary btn-wide" onclick={onDone}>Continue</button>
{:else}
  {#if ask}
    <input class="input" bind:value={typed} aria-label="Link or code" placeholder="Paste the link or code" autocomplete="off" autocapitalize="characters" spellcheck="false" disabled={busy} />
  {/if}
  <button class="btn btn-primary btn-wide get" onclick={get} disabled={busy}>
    {busy ? (part < 1 ? `Downloading… ${Math.round(part * 100)}%` : 'Adding…') : 'Download Everything'}
  </button>
  {#if busy}<div class="bar" aria-hidden="true"><div style:width="{part * 100}%"></div></div>{/if}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <p class="muted small">{busy ? 'Keep the app open until it finishes.' : `${ask ? PASTE_HINT : ''}${CONTENTS}`}</p>
{/if}

<style>
  h3 {
    margin: 0 0 6px;
    font-size: 1.15rem;
  }
  p {
    margin: 0;
  }
  ul {
    margin: 6px 0 16px;
    padding-left: 20px;
    line-height: 1.6;
  }
  .input {
    width: 100%;
    margin-bottom: 8px;
  }
  .get {
    padding: 16px 12px;
    line-height: 1.3;
    text-wrap: balance;
    font-size: 1.1rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .bar {
    height: 6px;
    margin-top: 10px;
    border-radius: 3px;
    background: var(--panel-2);
    overflow: hidden;
  }
  .bar div {
    height: 100%;
    background: var(--blue);
  }
  .small {
    margin-top: 10px;
    font-size: 0.88rem;
    text-align: center;
  }
  .error {
    color: var(--red);
    margin-top: 10px;
  }
</style>
