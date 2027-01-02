<script lang="ts">
  import { BODY_TYPES, prefs, saveBodyType, saveKeepScreenOn, saveTheme, saveWeightStep, saveWeightUnit, saveZoom, THEMES, WEIGHT_UNITS } from '../lib/prefs.svelte.ts';
  import { samsungInternet } from '../lib/install.svelte.ts';
  import { WEIGHT_STEPS } from '../lib/settings.ts';
  import ChartViewsEditor from './ChartViewsEditor.svelte';
  import BodyDiagram from './BodyDiagram.svelte';
  import SetColorsEditor from './SetColorsEditor.svelte';
  import VictoryPictures from './VictoryPictures.svelte';

  let { onChanged }: { onChanged: () => Promise<void> } = $props();
</script>

<div class="screen tab">
  <section class="settings-card">
    <h2>Theme</h2>
    <div class="seg" role="group" aria-label="Theme">
      {#each THEMES as t (t.id)}
        <button class:on={prefs.theme === t.id} aria-pressed={prefs.theme === t.id} onclick={() => saveTheme(t.id)}>{t.label}</button>
      {/each}
    </div>
    {#if prefs.theme === 'system'}<p class="hint">Follows the phone's dark or light setting; showing {prefs.shown} now.</p>{/if}
    {#if samsungInternet}
      <p class="muted samsung">
        <b>Colors look wrong?</b> Samsung Internet's own dark mode may be changing them. Open the Samsung Internet browser, go to
        <b>Settings › Webpage view and scrolling › Dark mode</b>, and turn off <b>Force dark mode for web content</b>. Then close Lift Tracker and open it again.
      </p>
    {/if}
  </section>

  <section class="settings-card">
    <h2>Male or female</h2>
    <p class="muted">For the muscle diagrams, and for exercise pictures that come in both.</p>
    <div class="seg" role="group" aria-label="Male or female">
      {#each BODY_TYPES as t (t.id)}
        <button class:on={prefs.bodyType === t.id} aria-pressed={prefs.bodyType === t.id} onclick={() => saveBodyType(t.id)}>{t.label}</button>
      {/each}
    </div>
    <div class="figure-preview"><BodyDiagram /></div>
  </section>

  <SetColorsEditor />

  <ChartViewsEditor />

  <section class="settings-card">
    <h2>Weights</h2>
    <div class="seg" role="group" aria-label="Weight unit">
      {#each WEIGHT_UNITS as u (u.id)}
        <button class:on={prefs.weightUnit === u.id} aria-pressed={prefs.weightUnit === u.id} onclick={() => saveWeightUnit(u.id)}>{u.label}</button>
      {/each}
    </div>
    <p class="hint">Weights you've already logged are converted, so you can switch at any time.</p>
    <h3>Weight step</h3>
    <p class="muted">How much the − and + buttons change the weight.</p>
    <div class="seg" role="group" aria-label="Weight step">
      {#each WEIGHT_STEPS[prefs.weightUnit] as s (s)}
        <button class:on={prefs.weightStep === s} aria-pressed={prefs.weightStep === s} onclick={() => saveWeightStep(s)}>{s} {prefs.weightUnit}</button>
      {/each}
    </div>
  </section>

  <section class="settings-card">
    <h2>Screen during workouts</h2>
    <div class="seg" role="group" aria-label="Screen during workouts">
      <button class:on={prefs.keepScreenOn} aria-pressed={prefs.keepScreenOn} onclick={() => saveKeepScreenOn(true)}>Keep on</button>
      <button class:on={!prefs.keepScreenOn} aria-pressed={!prefs.keepScreenOn} onclick={() => saveKeepScreenOn(false)}>Turn off as usual</button>
    </div>
    <p class="hint">
      {prefs.keepScreenOn
        ? "The screen stays on while a workout is open, so you don't have to unlock the phone between sets."
        : 'The screen turns off after the time set on your phone, even during a workout.'}
    </p>
  </section>

  <section class="settings-card">
    <h2>Zoom</h2>
    <div class="seg" role="group" aria-label="Zoom">
      <button class:on={!prefs.zoom} aria-pressed={!prefs.zoom} onclick={() => saveZoom(false)}>Off</button>
      <button class:on={prefs.zoom} aria-pressed={prefs.zoom} onclick={() => saveZoom(true)}>On</button>
    </div>
    <p class="hint">
      {prefs.zoom
        ? 'Pinch with two fingers to zoom in on any screen. Pinch back out to return to normal size.'
        : 'Every screen stays at its normal size, so the buttons at the top and bottom stay in place.'}
    </p>
  </section>

  <VictoryPictures onChanged={() => onChanged()} />
</div>

<style>
  .samsung {
    margin: 12px 0 0;
    line-height: 1.45;
  }
  h3 {
    font-size: 0.95rem;
    color: var(--gold);
    margin: 14px 0 4px;
  }
  .figure-preview {
    max-width: 240px;
    margin: 14px auto 0;
  }
</style>
