<script lang="ts">
  import ExerciseAnimation from './ExerciseAnimation.svelte';

  // Illustration d'un exercice pendant la séance guidée : la vidéo de la maison si elle existe (en boucle, muette, sans
  // contrôles, à la place du bonhomme), sinon l'animation en fil de fer. `still` (repos : exercice à venir) : la
  // vidéo reste sur sa première image ; `paused` suit la pause de la séance. Vidéo illisible : `onfail`, et le
  // bonhomme revient.
  type Props = { id: string; video: string | null; still?: boolean; paused?: boolean; height: number; label?: string; onfail?: (id: string) => void };
  let { id, video, still = false, paused = false, height, label, onfail }: Props = $props();

  let element = $state<HTMLVideoElement | null>(null);
  let broken = $state(false);

  $effect(() => {
    if (!element) return;
    element.muted = true; // lecture automatique permise seulement sans le son
    if (still || paused) element.pause();
    else element.play().catch(() => {}); // lecture refusée : la vidéo reste sur son image, pas de bonhomme pour autant
  });

  function failed() {
    broken = true;
    onfail?.(id);
  }
</script>

{#if video && !broken}
  <video
    bind:this={element}
    class="video"
    src={video}
    muted
    loop
    playsinline
    disablepictureinpicture
    preload="auto"
    style:height="{height}px"
    aria-label={label ?? 'Vidéo de l’exercice'}
    onerror={failed}
  ></video>
{:else}
  <ExerciseAnimation {id} {still} {paused} controls={false} {height} {label} />
{/if}

<style>
  .video {
    display: block;
    max-width: 100%;
    border-radius: 18px;
    background: var(--surface);
    object-fit: contain;
  }
</style>
