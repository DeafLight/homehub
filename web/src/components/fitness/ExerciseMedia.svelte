<script lang="ts">
  import { untrack } from 'svelte';
  import { BLANK_POSTER, driveVideo, releaseVideo } from '../../lib/exercise-videos.ts';
  import ExerciseAnimation from './ExerciseAnimation.svelte';

  // Illustration d'un exercice : la vidéo de la maison si elle existe (en boucle, muette, à la place du bonhomme),
  // sinon l'animation en fil de fer. Séance guidée (sans `controls`) : ni boutons ni ralenti, `still` (repos :
  // exercice à venir) laisse la vidéo sur sa première image et `paused` suit la pause de la séance. Page d'un
  // exercice (`controls`) : Pause/Lecture et Ralenti, comme pour le bonhomme ; à l'arrêt d'office si le système
  // demande moins d'animations ; `height` y est une hauteur au plus, la vidéo garde ses proportions. Vidéo illisible
  // ou lecture automatique refusée : le bonhomme, pour cette fois (la vidéo est retentée à l'étape suivante), et une
  // ligne dans la console (visible dans le journal de la télé, `adb logcat`). Vidéo quittée : décodeur rendu aussitôt.
  type Props = {
    id: string;
    video: string | null;
    still?: boolean;
    paused?: boolean;
    controls?: boolean;
    height: number;
    label?: string;
  };
  let { id, video, still = false, paused = false, controls = false, height, label }: Props = $props();

  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let element = $state<HTMLVideoElement | null>(null);
  let broken = $state(false);
  let playing = $state(untrack(() => !controls || !reduced));
  let slow = $state(false);

  $effect(() => {
    if (!element) return;
    let live = true;
    void driveVideo(element, { stop: still || paused || !playing, slow, current: () => live }).then((result) => {
      if (result !== 'blocked' || !live) return;
      console.warn(`[HomeHub] vidéo ${id} : lecture automatique refusée par l'appareil`);
      broken = true;
    });
    return () => {
      live = false;
    };
  });

  $effect(() => {
    const el = element;
    if (!el) return;
    return () => releaseVideo(el);
  });

  function failed() {
    const error = element?.error;
    console.warn(`[HomeHub] vidéo ${id} : illisible (code ${error?.code ?? '?'}${error?.message ? `, ${error.message}` : ''})`);
    broken = true;
  }
</script>

{#if video && !broken}
  <div class="media" class:boxed={controls}>
    <video
      bind:this={element}
      class="video"
      src={video}
      poster={BLANK_POSTER}
      muted
      loop
      playsinline
      disablepictureinpicture
      preload="auto"
      style:height={controls ? null : `${height}px`}
      style:max-height={controls ? `${height}px` : null}
      aria-label={label ?? 'Vidéo de l’exercice'}
      onerror={failed}
    ></video>
    {#if controls}
      <div class="controls">
        <button type="button" onclick={() => (playing = !playing)} aria-pressed={playing}>{playing ? 'Pause' : 'Lecture'}</button>
        <button type="button" class:on={slow} onclick={() => (slow = !slow)} aria-pressed={slow}>Ralenti</button>
      </div>
    {/if}
  </div>
{:else}
  <ExerciseAnimation {id} {still} {paused} {controls} height={controls ? 200 : height} {label} />
{/if}

<style>
  .media {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .media.boxed {
    padding: 12px 8px 10px;
    border-radius: 18px;
    background: var(--surface);
  }

  .video {
    display: block;
    max-width: 100%;
    border-radius: 18px;
    background: var(--surface);
    object-fit: contain;
  }

  .boxed .video {
    border-radius: 12px;
    background: var(--surface-2);
  }

  .controls {
    display: flex;
    gap: 8px;
  }

  .controls button {
    min-height: 40px;
    padding: 0 16px;
    border: 1px solid var(--border-strong);
    border-radius: 999px;
    background: none;
    color: var(--fg);
    font: inherit;
    font-weight: 600;
  }

  .controls button.on {
    border-color: var(--rain);
    background: var(--rain);
    color: var(--bg);
  }
</style>
