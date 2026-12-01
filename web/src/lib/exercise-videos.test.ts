// Tests du chargement des vidéos d'exercices. Séance guidée : ordre des étapes sans doublon, seules les vidéos
// disponibles et utiles chargées, l'échec d'une vidéo ou de la liste rend le bonhomme, libération en fin de séance.
// Page d'un exercice : une vidéo à la fois, liste lue une fois, réponse en retard jetée, échec et libération.
import { describe, expect, it } from 'vitest';
import { workoutSteps } from '../../../shared/fitness-workout.ts';
import { createVideoLibrary, createVideoViewer, type VideoSource, videoOrder } from './exercise-videos.ts';

const PLAN = {
  session: 1 as const,
  effort: 30,
  rest: 30,
  rounds: 2,
  exercises: [
    { family: 'jambes' as const, id: 'squats' },
    { family: 'gainage' as const, id: 'planche' },
  ],
};

function fakeBlobs() {
  const revoked: string[] = [];
  let n = 0;
  return { revoked, create: () => `blob:${++n}`, revoke: (url: string) => void revoked.push(url) };
}

describe('Vidéos de la séance guidée', () => {
  it('ordre : l’échauffement, puis les exercices de la séance, une fois chacun', () => {
    const order = videoOrder(workoutSteps(PLAN));
    expect(order.slice(0, 5)).toEqual(['marche-sur-place', 'genoux-hauts-marche', 'pas-chasses', 'squat-chaise', 'fentes-arriere']);
    expect(order.slice(5)).toEqual(['squats', 'planche']);
  });

  it('charge seulement les vidéos disponibles des exercices de la séance, dans l’ordre', async () => {
    const asked: string[] = [];
    const source: VideoSource = {
      ids: async () => ['planche', 'squats', 'burpees'],
      file: async (id) => (asked.push(id), new Blob([id])),
    };
    let changes = 0;
    const library = createVideoLibrary(source, () => changes++, fakeBlobs());
    await library.prepare(['marche-sur-place', 'squats', 'planche', 'squats']);
    expect(asked).toEqual(['squats', 'planche']);
    expect(changes).toBe(2);
    expect([library.url('squats'), library.url('planche'), library.url('marche-sur-place')]).toEqual(['blob:1', 'blob:2', null]);
    await library.prepare(['squats']);
    expect(asked).toHaveLength(2); // déjà prête : pas rechargée
  });

  it('une vidéo qui ne charge pas, ou ne se lit pas, laisse le bonhomme', async () => {
    const blobs = fakeBlobs();
    const source: VideoSource = {
      ids: async () => ['squats', 'planche'],
      file: async (id) => (id === 'squats' ? Promise.reject(new Error('HTTP 500')) : new Blob([id])),
    };
    const library = createVideoLibrary(source, () => {}, blobs);
    await library.prepare(['squats', 'planche']);
    expect(library.url('squats')).toBeNull();
    library.fail('planche');
    expect(library.url('planche')).toBeNull();
    expect(blobs.revoked).toEqual(['blob:1']);
    await library.prepare(['planche']);
    expect(library.url('planche')).toBeNull(); // illisible : pas réessayée
  });

  it('liste refusée : aucune vidéo, pas d’erreur ; fin de séance : adresses libérées', async () => {
    const refused = createVideoLibrary({ ids: () => Promise.reject(new Error('403')), file: async () => new Blob() }, () => {}, fakeBlobs());
    await refused.prepare(['squats']);
    expect(refused.url('squats')).toBeNull();

    const blobs = fakeBlobs();
    const library = createVideoLibrary({ ids: async () => ['squats', 'planche'], file: async (id) => new Blob([id]) }, () => {}, blobs);
    await library.prepare(['squats', 'planche']);
    library.dispose();
    expect(blobs.revoked).toEqual(['blob:1', 'blob:2']);
    expect(library.url('squats')).toBeNull();
  });
});

describe('Vidéo de la page d’un exercice', () => {
  function counted(available = ['squats', 'planche']) {
    const calls = { ids: 0, files: [] as string[] };
    const source: VideoSource = {
      ids: async () => (calls.ids++, available),
      file: async (id) => (calls.files.push(id), new Blob([id])),
    };
    return { calls, source };
  }

  it('une vidéo à la fois : la précédente libérée, la liste lue une seule fois', async () => {
    const { calls, source } = counted();
    const blobs = fakeBlobs();
    const viewer = createVideoViewer(source, blobs);
    expect(await viewer.show('squats')).toBe('blob:1');
    expect(await viewer.show('squats')).toBe('blob:1'); // déjà là : pas rechargée
    expect(await viewer.show('marche-sur-place')).toBeNull(); // pas de vidéo : le bonhomme
    expect(await viewer.show('planche')).toBe('blob:2');
    expect(blobs.revoked).toEqual(['blob:1']);
    expect(calls).toEqual({ ids: 1, files: ['squats', 'planche'] });
    viewer.release();
    expect(blobs.revoked).toEqual(['blob:1', 'blob:2']);
  });

  it('un autre exercice ouvert pendant le chargement : la réponse en retard est jetée', async () => {
    let finish: (b: Blob) => void = () => {};
    const blobs = fakeBlobs();
    const viewer = createVideoViewer(
      { ids: async () => ['squats', 'planche'], file: (id) => (id === 'squats' ? new Promise<Blob>((r) => (finish = r)) : Promise.resolve(new Blob([id]))) },
      blobs,
    );
    const late = viewer.show('squats');
    await Promise.resolve();
    await Promise.resolve();
    expect(await viewer.show('planche')).toBe('blob:1');
    finish(new Blob(['squats']));
    expect(await late).toBeNull();
    expect(blobs.revoked).toEqual([]); // la vidéo affichée reste
  });

  it('vidéo illisible : oubliée ; liste refusée : relue à l’ouverture suivante', async () => {
    const blobs = fakeBlobs();
    const viewer = createVideoViewer({ ids: async () => ['squats'], file: async (id) => new Blob([id]) }, blobs);
    expect(await viewer.show('squats')).toBe('blob:1');
    viewer.fail('squats');
    expect(blobs.revoked).toEqual(['blob:1']);
    expect(await viewer.show('squats')).toBeNull();

    let refuse = true;
    const retry = createVideoViewer({ ids: async () => (refuse ? Promise.reject(new Error('403')) : ['squats']), file: async (id) => new Blob([id]) }, fakeBlobs());
    expect(await retry.show('squats')).toBeNull();
    refuse = false;
    expect(await retry.show('squats')).toBe('blob:1');
  });
});
