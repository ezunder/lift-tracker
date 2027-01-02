<script lang="ts">
  // What a new user sees in a browser: how to install the app, before anything else.
  import { install, installNow, openIn, phone, shareMenu, useInBrowser } from '../lib/install.svelte.ts';

  import { setup, setupLink, showCode } from '../lib/setup.svelte.ts';

  const link = $derived(setup.code ? setupLink(setup.code) : null);
  const address = $derived(link ? link.replace(/^https?:\/\//, '') : location.host + location.pathname.replace(/\/$/, ''));
  let copied = $state('');

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      copied = text;
      setTimeout(() => (copied = ''), 4000);
    } catch {
      // It can still be selected by hand.
    }
  }
</script>

{#snippet shareIcon()}<svg viewBox="0 0 24 24" role="img" aria-label="Share"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2" /></svg>{/snippet}

<div class="card">
  {#if install.done}
    <h2>Installed!</h2>
    <p>Close this page, then open <b>Lift Tracker</b> from your home screen. It can take a minute to appear.</p>
  {:else}
    <h2>Install the app</h2>
    {#if link}
      <p class="muted">Your friend’s exercises, pictures and routines {phone === 'iphone' ? 'come with it' : 'will be waiting when you open it'}. It’s free, with no account or app store.</p>
    {:else}
      <p class="muted">Keep track of your workouts on this phone. It’s free, with no account or app store.</p>
    {/if}

    {#if openIn}
      <p class="first">First, open this page in <b>{openIn}</b>: <span class="address">{address}</span></p>
      {#if link}<button class="btn btn-wide copy" onclick={() => copy(link)}>{copied === link ? 'Copied ✓' : 'Copy the link'}</button>{/if}
    {/if}

    {#if phone === 'android'}
      {#if install.oneTap}
        <button class="btn btn-primary btn-wide now" onclick={installNow}>Install</button>
      {:else}
        <ol>
          <li>Tap the <b>⋮</b> menu in your browser.</li>
          <li>Tap <b>Add to Home screen</b> or <b>Install app</b>.</li>
          <li>Tap <b>Install</b>.</li>
        </ol>
        <p>Then open <b>Lift Tracker</b> from your home screen.</p>
      {/if}
    {:else if phone === 'iphone'}
      {@const code = setup.code ? showCode(setup.code) : null}
      <ol>
        {#if code}
          <li>
            Copy this code:
            <div class="code-row"><span class="address">{code}</span><button class="btn" onclick={() => copy(code)}>{copied === code ? 'Copied ✓' : 'Copy'}</button></div>
          </li>
        {/if}
        <li>
          {#if shareMenu === 'lines'}
            Tap <svg class="lines" viewBox="0 0 24 24" role="img" aria-label="the three lines"><path d="M3.5 6.4h17M3.5 12h17M3.5 17.6h11.3" /></svg> at the left of the address bar, then <b>Share</b>&nbsp;{@render shareIcon()}.
            <div class="muted note">Don’t see the lines? Tap {@render shareIcon()} in the toolbar.</div>
          {:else if shareMenu === 'dots'}
            Tap <b>⋯</b> next to the address bar, then <b>Share</b>&nbsp;{@render shareIcon()}.
            <div class="muted note">Don’t see <b>⋯</b>? Tap {@render shareIcon()} in the toolbar.</div>
          {:else}
            Tap the <b>Share</b> button&nbsp;{@render shareIcon()}.
          {/if}
        </li>
        <li>Scroll down and tap <b>Add to Home Screen</b>.{#if shareMenu}&#32;You may need to tap <b>View More</b> first.{/if}</li>
        <li>{#if shareMenu}Leave <b>Open as Web App</b> on, then tap <b>Add</b>.{:else}Tap <b>Add</b>.{/if}</li>
        <li>Open <b>Lift Tracker</b> from your home screen{#if code}&#32;and tap <b>Download everything</b>. It uses the code you copied{/if}.</li>
      </ol>
      {#if code}<p class="muted already">Already have the app? Paste the code there, in <b>Settings › Data</b>.</p>{/if}
    {:else}
      <p>This app is made for phones. Open this page on yours:</p>
      <p class="address big">{address}</p>
    {/if}

    {#if phone}<p class="muted trouble">Trouble installing? Tap Help above.</p>{/if}
    <button class="skip" onclick={useInBrowser}>Use it in this browser instead</button>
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
    font-size: 1.25rem;
  }
  p {
    margin: 0 0 14px;
    line-height: 1.45;
  }
  ol {
    margin: 0 0 16px;
    padding-left: 24px;
    font-size: 1.05rem;
    line-height: 1.5;
  }
  li + li {
    margin-top: 12px;
  }
  svg {
    width: 1.25em;
    height: 1.25em;
    vertical-align: -0.2em;
    fill: none;
    stroke: var(--blue);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  /* In the text color, as the iPhone shows it. */
  .lines {
    width: 1.4em;
    height: 1.4em;
    vertical-align: -0.32em;
    stroke: currentColor;
  }
  .note {
    margin-top: 2px;
    font-size: 0.88rem;
  }
  .first {
    background: var(--warn-bg);
    border: 1px solid var(--warn-line);
    border-radius: 10px;
    padding: 10px 12px;
  }
  .address {
    font-weight: 700;
    overflow-wrap: anywhere;
    user-select: all;
  }
  .big {
    font-size: 1.15rem;
    text-align: center;
  }
  .copy {
    margin-bottom: 16px;
  }
  .already {
    font-size: 0.92rem;
  }
  .code-row {
    margin-top: 8px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .now {
    padding: 16px 12px;
    font-size: 1.1rem;
    font-weight: 700;
  }
  .trouble {
    margin: 16px 0 0;
    font-size: 0.88rem;
    text-align: center;
  }
  .skip {
    display: block;
    margin: 8px auto 0;
    padding: 8px;
    background: none;
    border: none;
    color: var(--muted);
    font-size: 0.88rem;
    text-decoration: underline;
  }
</style>
