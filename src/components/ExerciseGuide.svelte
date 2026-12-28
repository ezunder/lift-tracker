<script lang="ts">
  // How to do an exercise, all on one page: muscles, pictures, video, instructions, tips, links and further reading.
  // Parts an exercise doesn't have are left out.
  import { onMount } from 'svelte';
  import { getPhotos } from '../lib/edit.ts';
  import { parseLinks, siteName, videoPreviews, youtubeVideo } from '../lib/links.ts';
  import { hasMuscles, musclesText } from '../lib/muscles.ts';
  import type { Exercise } from '../lib/types.ts';
  import BodyDiagram from './BodyDiagram.svelte';
  import LongText from './LongText.svelte';

  /** Show it inside {#key exercise.id}, so each exercise starts fresh. */
  let { exercise }: { exercise: Exercise } = $props();

  let photoUrls = $state<string[]>([]);
  let loaded = $state(false);
  onMount(() => {
    let urls: string[] = [];
    let gone = false;
    getPhotos(exercise.id!).then((list) => {
      if (gone) return;
      urls = list.map((p) => URL.createObjectURL(p.blob));
      photoUrls = urls;
      loaded = true;
    });
    return () => {
      gone = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  });

  const video = $derived(youtubeVideo(exercise.youtubeUrl));
  const previews = $derived(video ? videoPreviews(video) : []);
  /** Which preview picture is being tried; past the end when none would load. */
  let preview = $state(0);
  let playing = $state(false);
  let offline = $state(false);
  const links = $derived(parseLinks(exercise.url));
  const reading = $derived(parseLinks(exercise.furtherReading ?? ''));
  const empty = $derived(
    loaded && !hasMuscles(exercise) && !photoUrls.length && !exercise.youtubeUrl && !exercise.instructions && !exercise.tips && !links.length && !reading.length,
  );

  /** For a size a video doesn't have, YouTube sends a gray picture 120 pixels wide. Try the next one. */
  function checkPreview(e: Event) {
    if ((e.currentTarget as HTMLImageElement).naturalWidth <= 120) preview++;
  }

  function play() {
    offline = !navigator.onLine;
    playing = !offline;
  }
</script>

{#if hasMuscles(exercise)}
  <div class="body-big">
    <BodyDiagram primary={exercise.primaryMuscles} secondary={exercise.secondaryMuscles} labels />
  </div>
  {#if exercise.primaryMuscles?.length}
    <p class="muscles"><span class="swatch primary"></span><strong>Primary:</strong> {musclesText(exercise.primaryMuscles)}</p>
  {/if}
  {#if exercise.secondaryMuscles?.length}
    <p class="muscles"><span class="swatch secondary"></span><strong>Secondary:</strong> {musclesText(exercise.secondaryMuscles)}</p>
  {/if}
{/if}

{#if photoUrls.length > 0}
  <section>
    <h3>{photoUrls.length > 1 ? 'Pictures' : 'Picture'}</h3>
    {#each photoUrls as url, i (url)}
      <img class="photo" src={url} alt="{exercise.name}, picture {i + 1}" />
    {/each}
  </section>
{/if}

{#if exercise.youtubeUrl}
  <section>
    <h3>Video</h3>
    {#if video}
      <div class="video" class:short={video.short && (playing || preview < previews.length)}>
        {#if playing}
          <iframe
            title="{exercise.name} video"
            src="https://www.youtube-nocookie.com/embed/{video.id}?rel=0&autoplay=1&playsinline=1"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowfullscreen
          ></iframe>
        {:else}
          <button class="play" aria-label="Play the {exercise.name} video" onclick={play}>
            {#if preview < previews.length}
              <img
                src={previews[preview]}
                alt=""
                loading="lazy"
                crossorigin="anonymous"
                referrerpolicy="no-referrer"
                onload={checkPreview}
                onerror={() => preview++}
              />
            {/if}
            <span class="play-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg></span>
          </button>
        {/if}
      </div>
      {#if offline}<p class="muted note" role="status">Videos need an internet connection.</p>{/if}
      <p class="note"><a href={exercise.youtubeUrl} target="_blank" rel="noopener noreferrer">Open in YouTube ↗</a></p>
    {:else}
      <a class="list-row site" href={exercise.youtubeUrl} target="_blank" rel="noopener noreferrer">
        <span class="grow">{siteName(exercise.youtubeUrl)}</span><span aria-hidden="true">↗</span>
      </a>
    {/if}
  </section>
{/if}

{#if exercise.instructions}
  <section>
    <h3>Instructions</h3>
    <LongText text={exercise.instructions} label="instructions" />
  </section>
{/if}

{#if exercise.tips}
  <section>
    <h3>Tips</h3>
    <LongText text={exercise.tips} label="tips" />
  </section>
{/if}

{#if links.length > 0}
  <section>
    <h3>{links.length > 1 ? 'Links' : 'Link'}</h3>
    {#each links as l, i (i)}
      {#if l.url}
        <a class="list-row site" href={l.url} target="_blank" rel="noopener noreferrer">
          <span class="grow">{l.label || siteName(l.url)}</span><span aria-hidden="true">↗</span>
        </a>
      {:else}
        <p class="plain">{l.label}</p>
      {/if}
    {/each}
  </section>
{/if}

{#if reading.length > 0}
  <section>
    <h3>Further Reading</h3>
    <ul class="reading">
      {#each reading as l, i (i)}
        <li>
          {#if l.url}
            <a href={l.url} target="_blank" rel="noopener noreferrer">{l.label || siteName(l.url)}</a>
          {:else}
            {l.label}
          {/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}

{#if empty}
  <p class="muted">Nothing here yet. Add muscles, photos, a video or instructions in Settings, under Exercises.</p>
{/if}

<style>
  .body-big {
    width: 100%;
    max-width: 440px;
    margin: 4px auto 10px;
  }
  .muscles {
    margin: 6px 0;
    color: var(--text-2);
  }
  .swatch {
    display: inline-block;
    width: 12px;
    height: 12px;
    border-radius: 3px;
    margin-right: 8px;
    vertical-align: -1px;
  }
  .swatch.primary {
    background: var(--muscle-primary);
  }
  .swatch.secondary {
    background: var(--muscle-secondary);
  }
  section {
    margin-top: 26px;
  }
  h3 {
    margin: 0 0 10px;
    padding-left: 8px;
    border-left: 3px solid var(--cyan);
    color: var(--cyan);
    font-size: 0.95rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 1px;
  }
  .photo {
    display: block;
    width: 100%;
    max-width: 480px;
    margin: 0 auto 12px;
    border-radius: 12px;
  }
  .video {
    aspect-ratio: 16 / 9;
    max-width: 480px;
    margin: 0 auto;
    border-radius: 12px;
    overflow: hidden;
    background: #111;
  }
  /* Vertical videos are narrower, so the whole video fits on the screen. */
  .video.short {
    aspect-ratio: 9 / 16;
    max-width: min(100%, 36dvh);
  }
  .video iframe,
  .play,
  .play img {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
  }
  .play {
    position: relative;
    padding: 0;
    background: none;
  }
  .play img {
    object-fit: cover;
  }
  .play-icon {
    position: absolute;
    inset: 0;
    margin: auto;
    width: 68px;
    height: 48px;
    border-radius: 12px;
    background: rgba(0, 0, 0, 0.72);
    display: grid;
    place-items: center;
  }
  .play:active .play-icon {
    background: #d00;
  }
  .play-icon svg {
    width: 32px;
    fill: #fff;
  }
  .note {
    margin: 8px 0 0;
    text-align: center;
    font-size: 0.88rem;
  }
  .note a {
    color: var(--blue);
    display: inline-block;
    padding: 6px;
  }
  .plain {
    margin: 6px 0;
    color: var(--text-2);
  }
  .reading {
    margin: 0;
    padding-left: 20px;
    color: var(--text-2);
    font-size: 0.92rem;
    line-height: 1.45;
  }
  .reading a {
    display: block;
    padding: 6px 0;
    color: var(--blue);
    overflow-wrap: anywhere;
  }
  .site {
    color: var(--text);
    text-decoration: none;
  }
</style>
