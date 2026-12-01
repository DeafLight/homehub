// Vidéos d'exercices fournies par la maison, hors dépôt : un dossier (par défaut `sport-videos` dans le dossier d'état),
// un fichier par exercice nommé d'après son id du catalogue (shared/fitness-catalogue.ts), en .mp4 ou .webm, par
// exemple `squat.mp4`. Le dossier est relu à chaque demande : une vidéo déposée ou retirée compte tout de suite, sans
// redémarrage. Les fichiers au nom inconnu, d'un autre format ou trop lourds sont ignorés.
import { readdir, readFile, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { exerciseById } from '../../shared/fitness-catalogue.ts';

/** Formats acceptés, dans l'ordre de préférence quand un exercice a les deux. */
export const VIDEO_TYPES: Readonly<Record<string, string>> = { '.mp4': 'video/mp4', '.webm': 'video/webm' };

/** Au-delà, la vidéo est ignorée : elle est chargée entière par l'appareil avant la séance. */
export const MAX_VIDEO_BYTES = 30 * 1024 * 1024;

export type ExerciseVideo = { body: Uint8Array; type: string };

export type ExerciseVideos = {
  /** Ids des exercices qui ont une vidéo, triés. */
  ids(): Promise<string[]>;
  /** La vidéo de l'exercice `id`, ou null. */
  video(id: string): Promise<ExerciseVideo | null>;
};

/** Aucune vidéo (tests, ou dossier non fourni). */
export const NO_VIDEOS: ExerciseVideos = { ids: async () => [], video: async () => null };

export function createExerciseVideos({ dir }: { dir: string }): ExerciseVideos {
  /** Fichier retenu pour chaque exercice. */
  async function files(): Promise<Map<string, string>> {
    const names = await readdir(dir).catch(() => [] as string[]);
    const found = new Map<string, string>();
    for (const ext of Object.keys(VIDEO_TYPES)) {
      for (const name of names.sort()) {
        if (extname(name).toLowerCase() !== ext) continue;
        const id = name.slice(0, -ext.length);
        if (found.has(id) || !exerciseById(id)) continue;
        const info = await stat(join(dir, name)).catch(() => null);
        if (info?.isFile() && info.size > 0 && info.size <= MAX_VIDEO_BYTES) found.set(id, name);
      }
    }
    return found;
  }

  return {
    async ids() {
      return [...(await files()).keys()].sort();
    },

    async video(id) {
      const name = (await files()).get(id);
      if (!name) return null;
      const body = await readFile(join(dir, name)).catch(() => null);
      return body ? { body, type: VIDEO_TYPES[extname(name).toLowerCase()] } : null;
    },
  };
}
