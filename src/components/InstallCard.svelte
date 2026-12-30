<script lang="ts">
  // What a new user sees in a browser: how to install the app, before anything else.
  import { install, installNow, openIn, phone, useInBrowser } from '../lib/install.svelte.ts';

  const address = location.host + location.pathname.replace(/\/$/, '');
</script>

<div class="card">
  {#if install.done}
    <h2>Installed!</h2>
    <p>Close this page, then open <b>Lift Tracker</b> from your home screen. It can take a minute to appear.</p>
  {:else}
    <h2>Install the app</h2>
    <p class="muted">Keep track of your workouts on this phone. It’s free, with no account or app store.</p>

    {#if openIn}
      <p class="first">First, open this page in <b>{openIn}</b>: <span class="address">{address}</span></p>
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
      <ol>
        <li>
          Tap the <b>Share</b> button
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2" /></svg>. You may need to tap <b>⋯</b> first.
        </li>
        <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
        <li>Tap <b>Add</b>.</li>
      </ol>
      <p>Then open <b>Lift Tracker</b> from your home screen.</p>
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
