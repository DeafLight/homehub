// Vidéos d'exercices de la maison : la liste des exercices qui en ont une, puis les vidéos gardées en adresse blob: (la
// balise video ne sait pas envoyer les en-têtes d'accès). Séance guidée (tablette, télé) : toutes celles de la séance,
// chargées dans l'ordre des étapes (createVideoLibrary). Page d'un exercice (téléphone, tablette) : celle de
// l'exercice ouvert seulement (createVideoViewer). Sans vidéo, ou si elle ne charge pas, le bonhomme en fil de fer.
import type { WorkoutStep } from '../../../shared/fitness-workout.ts';

export type VideoSource = {
  ids(): Promise<string[]>;
  file(id: string): Promise<Blob>;
};

/** Exercices de la séance, sans doublon, dans l'ordre où ils apparaissent (échauffement d'abord). */
export function videoOrder(steps: readonly WorkoutStep[]): string[] {
  return [...new Set(steps.map((s) => s.exercise.id))];
}

type Blobs = { create(b: Blob): string; revoke(url: string): void };
const BROWSER_BLOBS: Blobs = { create: (b) => URL.createObjectURL(b), revoke: (u) => URL.revokeObjectURL(u) };

export type VideoLibrary = {
  /** Charge les vidéos disponibles des exercices `wanted`, une à une ; `onChange` à chaque vidéo prête. */
  prepare(wanted: readonly string[]): Promise<void>;
  /** Adresse de la vidéo prête de l'exercice, ou null. */
  url(id: string): string | null;
  /** Libère les adresses (fin de séance). */
  dispose(): void;
};

export function createVideoLibrary(
  source: VideoSource,
  onChange: () => void = () => {},
  blobs: Blobs = BROWSER_BLOBS,
): VideoLibrary {
  const urls = new Map<string, string>();
  let disposed = false;

  return {
    async prepare(wanted) {
      const available = new Set(await source.ids().catch(() => [] as string[]));
      for (const id of wanted) {
        if (disposed) return;
        if (!available.has(id) || urls.has(id)) continue;
        const blob = await source.file(id).catch(() => null);
        if (!blob || disposed) continue;
        urls.set(id, blobs.create(blob));
        onChange();
      }
    },

    url: (id) => urls.get(id) ?? null,

    dispose() {
      disposed = true;
      for (const url of urls.values()) blobs.revoke(url);
      urls.clear();
    },
  };
}

export type VideoViewer = {
  /** Adresse de la vidéo de l'exercice `id`, ou null (pas de vidéo, échec, ou un autre exercice ouvert entre-temps). */
  show(id: string): Promise<string | null>;
  /** Libère la vidéo gardée (page quittée). */
  release(): void;
};

/**
 * Vidéo de l'exercice ouvert, une seule à la fois : la précédente est libérée quand une autre arrive ; une réponse
 * arrivée après l'ouverture d'un autre exercice est jetée. La liste des ids est lue une fois (relue après un échec).
 */
export function createVideoViewer(source: VideoSource, blobs: Blobs = BROWSER_BLOBS): VideoViewer {
  let ids: Promise<Set<string>> | null = null;
  let current: { id: string; url: string } | null = null;
  let asked = 0;

  const release = () => {
    if (current) blobs.revoke(current.url);
    current = null;
  };

  return {
    async show(id) {
      const ticket = ++asked;
      ids ??= source.ids().then(
        (list) => new Set(list),
        () => ((ids = null), new Set<string>()),
      );
      const available = await ids;
      if (ticket !== asked) return null;
      if (!available.has(id)) return null;
      if (current?.id === id) return current.url;
      const blob = await source.file(id).catch(() => null);
      if (!blob || ticket !== asked) return null;
      release();
      current = { id, url: blobs.create(blob) };
      return current.url;
    },

    release,
  };
}

/** Ce dont la conduite d'une vidéo a besoin : la balise video, ou un faux dans les tests. */
export type VideoLike = {
  readyState: number;
  muted: boolean;
  playbackRate: number;
  play(): Promise<void>;
  pause(): void;
  removeAttribute(name: string): void;
  load(): void;
};

/**
 * Image transparente d'un pixel, en `poster` : la WebView d'Android (télé, Fully Kiosk) n'affiche plus son icône de
 * lecture grise tant que la vidéo n'a pas d'image décodée.
 */
export const BLANK_POSTER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/** Vitesse du ralenti, la même que pour le bonhomme. */
export const SLOW_RATE = 0.4;

/** HTMLMediaElement.HAVE_CURRENT_DATA : l'image en cours est décodée. */
const HAVE_CURRENT_DATA = 2;

export type DriveResult = 'playing' | 'paused' | 'blocked' | 'interrupted';

/**
 * Lance la vidéo, ou l'arrête (`stop` : repos, pause de la séance, bouton Pause). Arrêtée mais sans image encore
 * décodée (Android ne précharge pas) : lancée un instant pour obtenir sa première image, puis arrêtée. `blocked` :
 * lecture automatique refusée par l'appareil (le bonhomme reprend la place) ; `interrupted` : une autre consigne est
 * arrivée entre-temps (`current` faux) ou la lecture a été coupée, rien à faire.
 */
export async function driveVideo(
  video: VideoLike,
  { stop, slow = false, current = () => true }: { stop: boolean; slow?: boolean; current?: () => boolean },
): Promise<DriveResult> {
  video.muted = true; // lecture automatique permise seulement sans le son
  video.playbackRate = slow ? SLOW_RATE : 1;
  if (stop && video.readyState >= HAVE_CURRENT_DATA) {
    video.pause();
    return 'paused';
  }
  try {
    await video.play();
  } catch (err) {
    return (err as Error | null)?.name === 'NotAllowedError' && current() ? 'blocked' : 'interrupted';
  }
  if (!current()) return 'interrupted';
  if (!stop) return 'playing';
  video.pause();
  return 'paused';
}

/**
 * Rend tout de suite le décodeur (vidéo quittée) : certaines télés n'en ont qu'un, et la vidéo suivante doit pouvoir
 * le prendre sans attendre que le navigateur s'en aperçoive.
 */
export function releaseVideo(video: VideoLike): void {
  video.pause();
  video.removeAttribute('src');
  video.load();
}
