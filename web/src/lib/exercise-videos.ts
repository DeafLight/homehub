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
  /** La vidéo n'a pas pu être lue : oubliée, le bonhomme revient. */
  fail(id: string): void;
  /** Libère les adresses (fin de séance). */
  dispose(): void;
};

export function createVideoLibrary(
  source: VideoSource,
  onChange: () => void = () => {},
  blobs: Blobs = BROWSER_BLOBS,
): VideoLibrary {
  const urls = new Map<string, string>();
  const failed = new Set<string>();
  let disposed = false;

  return {
    async prepare(wanted) {
      const available = new Set(await source.ids().catch(() => [] as string[]));
      for (const id of wanted) {
        if (disposed) return;
        if (!available.has(id) || urls.has(id) || failed.has(id)) continue;
        const blob = await source.file(id).catch(() => null);
        if (!blob || disposed) continue;
        urls.set(id, blobs.create(blob));
        onChange();
      }
    },

    url: (id) => urls.get(id) ?? null,

    fail(id) {
      failed.add(id);
      const url = urls.get(id);
      if (!url) return;
      urls.delete(id);
      blobs.revoke(url);
      onChange();
    },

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
  /** La vidéo n'a pas pu être lue : oubliée jusqu'à la fin de la page. */
  fail(id: string): void;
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
  const failed = new Set<string>();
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
      if (!available.has(id) || failed.has(id)) return null;
      if (current?.id === id) return current.url;
      const blob = await source.file(id).catch(() => null);
      if (!blob || ticket !== asked) return null;
      release();
      current = { id, url: blobs.create(blob) };
      return current.url;
    },

    fail(id) {
      failed.add(id);
      if (current?.id === id) release();
    },

    release,
  };
}
