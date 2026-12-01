// Tests du dossier des vidéos d'exercices : un fichier par id du catalogue, .mp4 préféré à .webm, les noms inconnus,
// autres formats, fichiers vides ou trop lourds ignorés, dossier absent sans erreur, dépôt pris en compte sans relance.
import { mkdirSync, mkdtempSync, truncateSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createExerciseVideos, MAX_VIDEO_BYTES } from './exercise-videos.ts';

function folder() {
  const dir = mkdtempSync(join(tmpdir(), 'homehub-videos-'));
  const put = (name: string, body = 'vidéo') => writeFileSync(join(dir, name), body);
  return { dir, put };
}

describe('Vidéos des exercices', () => {
  it('retient les fichiers nommés d’après un id du catalogue, en mp4 ou webm', async () => {
    const { dir, put } = folder();
    put('squats.mp4');
    put('planche.WEBM');
    put('pompes-mur.mov'); // autre format
    put('inconnu.mp4'); // pas dans le catalogue
    put('burpees.mp4', ''); // vide
    put('notes.txt');
    mkdirSync(join(dir, 'gainage.mp4')); // dossier
    const videos = createExerciseVideos({ dir });
    expect(await videos.ids()).toEqual(['planche', 'squats']);
    expect(await videos.video('planche')).toEqual({ body: Buffer.from('vidéo'), type: 'video/webm' });
    expect(await videos.video('pompes-mur')).toBeNull();
    expect(await videos.video('../squats')).toBeNull();
  });

  it('préfère le mp4 quand un exercice a les deux, et ignore les vidéos trop lourdes', async () => {
    const { dir, put } = folder();
    put('squats.webm', 'webm');
    put('squats.mp4', 'mp4');
    put('burpees.mp4');
    truncateSync(join(dir, 'burpees.mp4'), MAX_VIDEO_BYTES + 1);
    const videos = createExerciseVideos({ dir });
    expect(await videos.ids()).toEqual(['squats']);
    expect(await videos.video('squats')).toEqual({ body: Buffer.from('mp4'), type: 'video/mp4' });
  });

  it('dossier absent : aucune vidéo ; une vidéo déposée ensuite compte tout de suite', async () => {
    const { dir } = folder();
    const missing = join(dir, 'sport-videos');
    const videos = createExerciseVideos({ dir: missing });
    expect(await videos.ids()).toEqual([]);
    expect(await videos.video('squats')).toBeNull();
    mkdirSync(missing);
    writeFileSync(join(missing, 'squats.mp4'), 'vidéo');
    expect(await videos.ids()).toEqual(['squats']);
  });
});
