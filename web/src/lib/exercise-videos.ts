// Vidéos d'exercices de la séance guidée (tablette, télé) : la liste des exercices qui en ont une, puis chaque vidéo
// utile à la séance, chargée dans l'ordre des étapes et gardée en adresse blob: (la balise video ne sait pas envoyer
// les en-têtes d'accès). Sans vidéo, ou si elle ne charge pas, l'écran garde le bonhomme en fil de fer.
import type { WorkoutStep } from '../../../shared/fitness-workout.ts';

export type VideoSource = {
  ids(): Promise<string[]>;
  file(id: string): Promise<Blob>;
};

/** Exercices de la séance, sans doublon, dans l'ordre où ils apparaissent (échauffement d'abord). */
export function videoOrder(steps: readonly WorkoutStep[]): string[] {
  return [...new Set(steps.map((s) => s.exercise.id))];
}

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
  blobs: { create(b: Blob): string; revoke(url: string): void } = { create: (b) => URL.createObjectURL(b), revoke: (u) => URL.revokeObjectURL(u) },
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
