import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { FitnessState } from '../shared/fitness.ts';
import type { TabletSession } from '../shared/fitness-workout.ts';
import { createAccess, kioskKeyMatcher } from './access.ts';
import { parseConfig } from './config.ts';
import { createConfigStore } from './config-store.ts';
import { createFitnessApi } from './fitness-api.ts';
import { createHousehold } from './household.ts';
import { createDeviceStore } from './sources/devices.ts';
import { createExerciseVideos } from './sources/exercise-videos.ts';
import { createFitnessStore } from './sources/fitness.ts';
import { connectedFrom, NOW } from './testing.ts';

const TABLET = '192.168.1.50';

async function setup(actor: string | null = 'alex', initial?: unknown) {
  let now = new Date(NOW); // lundi 2 novembre 2026, 18:00
  const clock = () => new Date(now);
  const config = createConfigStore(
    parseConfig({
      members: [
        { id: 'alex', name: 'Alex', color: '#5b8def', parent: true, fitness: true },
        { id: 'sam', name: 'Sam', color: '#e8964a', parent: true },
      ],
      kiosk: { addresses: [TABLET] },
    }),
  );
  const dir = mkdtempSync(join(tmpdir(), 'homehub-fitness-'));
  const devices = createDeviceStore({ path: join(dir, 'devices.json'), clock });
  const token = async (ownerId: string) => (await devices.claim(devices.createCode(ownerId).code, 'Téléphone'))!.token;
  const alex = await token('alex');
  const sam = await token('sam');
  const access = createAccess({ config, devices, isKey: kioskKeyMatcher(undefined), actorOf: () => actor });
  const path = join(dir, 'fitness.json');
  if (initial) writeFileSync(path, JSON.stringify(initial));
  const fitness = createFitnessStore({ path, clock });
  const videosDir = join(dir, 'sport-videos');
  mkdirSync(videosDir);
  writeFileSync(join(videosDir, 'squats.mp4'), 'vidéo');
  const api = createFitnessApi({ fitness, household: createHousehold(config), access, videos: createExerciseVideos({ dir: videosDir }) });
  const call = async <T = FitnessState>(method: string, url: string, body?: unknown, auth: string | null = alex, from = '192.168.1.20') => {
    const res = await api.request(
      url,
      {
        method,
        headers: { 'Content-Type': 'application/json', ...(auth && { Authorization: `Bearer ${auth}` }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      },
      connectedFrom(from),
    );
    return { status: res.status, json: (await res.json()) as T & { error?: string } };
  };
  const later = (days: number) => (now = new Date(now.getTime() + days * 86_400_000));
  /** Lecture brute (vidéos). */
  const raw = (url: string, auth: string | null = alex, from = '192.168.1.20') =>
    api.request(url, { headers: auth ? { Authorization: `Bearer ${auth}` } : {} }, connectedFrom(from));
  return { call, raw, sam, later, path, clock };
}

describe('API du programme de renforcement', () => {
  it('réservée au téléphone de la personne : ni la tablette, ni un autre membre, ni un profil sans programme', async () => {
    const { call, sam } = await setup();
    expect((await call('GET', '/fitness')).json).toMatchObject({ palier: 1, effort: 30, rest: 30, sessions: [] });
    expect((await call('GET', '/fitness', undefined, null)).status).toBe(403);
    expect((await call('GET', '/fitness', undefined, null, TABLET)).status).toBe(403);
    expect((await call('GET', '/fitness', undefined, sam)).status).toBe(404);
    expect((await call('GET', '/fitness', undefined, 'faux')).status).toBe(401);
  });

  it('enregistre une séance avec les exercices du programme, et le rythme du moment', async () => {
    const { call, path } = await setup();
    const res = await call('POST', '/fitness/sessions', {
      session: 1,
      rpe: 3,
      exercises: [{ family: 'poussee', rating: 'dur', pain: 'poignets', reps: 8, note: 'poignet droit' }],
    });
    expect(res.status).toBe(201);
    const [s] = res.json.sessions;
    expect(s).toMatchObject({ session: 1, palier: 1, effort: 30, rest: 30, rounds: 3, rpe: 3, stopped: false });
    expect(s.exercises).toHaveLength(6);
    expect(s.exercises.find((e) => e.family === 'poussee')).toEqual({
      family: 'poussee', exercise: 'pompes-mur', rating: 'dur', pain: 'poignets', reps: 8, note: 'poignet droit',
    });
    expect(JSON.parse(readFileSync(path, 'utf8')).members.alex.sessions).toHaveLength(1);
    expect((await call('POST', '/fitness/sessions', { session: 4, rpe: 3, exercises: [] })).status).toBe(400);
    expect((await call('DELETE', `/fitness/sessions/${s.id}`)).json.sessions).toEqual([]);
  });

  it('accepte une gêne : remplaçant doux à la séance suivante', async () => {
    const { call } = await setup();
    await call('POST', '/fitness/sessions', { session: 1, rpe: 2, exercises: [{ family: 'jambes', pain: 'genoux' }] });
    const res = await call('POST', '/fitness/slots', { session: 1, family: 'jambes', change: 'gentle' });
    expect(res.json.slots['1-jambes']).toMatchObject({ swap: 'pont-fessier' });
    expect((await call('POST', '/fitness/slots', { session: 1, family: 'poussee', change: 'easier' })).status).toBe(400);
  });

  it('bilan : choix du rythme proposé, la semaine finie, une seule fois par semaine', async () => {
    const { call, later } = await setup();
    for (const session of [1, 2]) {
      await call('POST', '/fitness/sessions', { session, rpe: 2, exercises: [] });
      later(1);
    }
    // Deux bonnes séances suffisent, mais le bilan attend la fin de la semaine.
    expect((await call('POST', '/fitness/rhythm', { week: '2026-11-02', option: 'up-longer' })).status).toBe(409);
    later(5); // lundi suivant
    expect((await call('POST', '/fitness/rhythm', { week: '2026-11-02', option: 'down-same' })).status).toBe(400);
    const res = await call('POST', '/fitness/rhythm', { week: '2026-11-02', option: 'up-longer' });
    expect(res.json).toMatchObject({ palier: 1, effort: 35, rest: 30 });
    expect(res.json.reviews['2026-11-02']).toMatchObject({ choice: 'up-longer', from: { effort: 30, rest: 30 } });
    expect((await call('POST', '/fitness/rhythm', { week: '2026-11-02', option: 'keep' })).status).toBe(409);
  });

  it('palier suivant en deux temps : la moitié des exercices passe, l’autre au bon bilan suivant', async () => {
    // Fichier d'une version d'avant (ni réglages, ni palier en deux temps) : relu avec les valeurs par défaut.
    const legacy = { version: 1, members: { alex: { palier: 1, effort: 45, rest: 15, slots: {}, sessions: [], weeks: {}, reviews: {} } } };
    const { call, later } = await setup('alex', legacy);
    expect((await call('GET', '/fitness')).json).toMatchObject({ settings: { band: false, noJump: false }, stage: null });
    for (const session of [1, 2]) {
      await call('POST', '/fitness/sessions', { session, rpe: 2, exercises: [] });
      later(1);
    }
    later(5);
    const res = await call('POST', '/fitness/rhythm', { week: '2026-11-02', option: 'next-palier' });
    expect(res.json).toMatchObject({ palier: 2, effort: 35, stage: { moved: ['jambes', 'dos', 'gainage'], waiting: ['cardio', 'poussee', 'unilateral'] } });
  });

  it('réglages du programme : élastique et sans sauts, la séance du jour suit', async () => {
    const { call } = await setup();
    expect((await call('GET', '/fitness')).json.settings).toEqual({ band: false, noJump: false });
    const res = await call('PUT', '/fitness/settings', { band: true, noJump: true });
    expect(res.json.settings).toEqual({ band: true, noJump: true });
    const tablet = await call<TabletSession>('GET', '/fitness/tablet', undefined, null, TABLET);
    expect(tablet.json.exercises).toContainEqual({ family: 'dos', id: 'rowing-elastique' });
    expect((await call('PUT', '/fitness/settings', { band: 'oui' })).status).toBe(400);
    expect((await call('PUT', '/fitness/settings', { band: true, noJump: false }, null, TABLET)).status).toBe(403);
  });

  it('cardio et tour de taille de la semaine (un lundi)', async () => {
    const { call, path, clock } = await setup();
    expect((await call('PUT', '/fitness/weeks/2026-11-02', { cardio: 90, waist: 92.5 })).json.weeks).toEqual({ '2026-11-02': { cardio: 90, waist: 92.5 } });
    expect((await call('PUT', '/fitness/weeks/2026-11-03', { cardio: 90, waist: null })).status).toBe(400);
    expect((await call('PUT', '/fitness/weeks/2026-11-02', { cardio: null, waist: null })).json.weeks).toEqual({});
    // Relu depuis le fichier au redémarrage.
    await call('PUT', '/fitness/weeks/2026-11-02', { cardio: 30, waist: null });
    const again = createFitnessStore({ path, clock });
    await again.load();
    expect(again.get('alex').weeks).toEqual({ '2026-11-02': { cardio: 30, waist: null } });
  });

  it('séance du jour sur la tablette : la personne reconnue seule, sans rien de personnel', async () => {
    const { call } = await setup();
    await call('PUT', '/fitness/weeks/2026-11-02', { cardio: 20, waist: 90 });
    const res = await call<TabletSession>('GET', '/fitness/tablet', undefined, null, TABLET);
    expect(res.status).toBe(200);
    expect(res.json).toEqual({
      ownerId: 'alex', session: 1, palier: 1, rounds: 3, effort: 30, rest: 30,
      exercises: expect.arrayContaining([{ family: 'poussee', id: 'pompes-mur' }]),
    });
    expect(res.json.exercises).toHaveLength(6);
    expect(JSON.stringify(res.json)).not.toMatch(/waist|weeks|sessions|note/);
    // Pas depuis un téléphone, même celui de la personne.
    expect((await call('GET', '/fitness/tablet')).status).toBe(403);
  });

  it('sur la tablette : personne de reconnu, ou un profil sans programme, rien', async () => {
    const nobody = await setup(null);
    const res = await nobody.call('GET', '/fitness/tablet', undefined, null, TABLET);
    expect(res.status).toBe(403);
    expect(res.json).toMatchObject({ identify: true });
    const sam = await setup('sam');
    expect((await sam.call('GET', '/fitness/tablet', undefined, null, TABLET)).status).toBe(404);
    expect((await sam.call('POST', '/fitness/tablet/sessions', { session: 1, rpe: 3 }, null, TABLET)).status).toBe(404);
  });

  it('fin de séance guidée : notée avec les exercices du programme, la séance suivante vient', async () => {
    const { call } = await setup();
    const res = await call<TabletSession>('POST', '/fitness/tablet/sessions', { session: 1, rpe: 4, stopped: true, note: 'ignorée' }, null, TABLET);
    expect(res.status).toBe(201);
    expect(res.json.session).toBe(2);
    const [s] = (await call('GET', '/fitness')).json.sessions;
    expect(s).toMatchObject({ session: 1, rpe: 4, stopped: true, note: null });
    expect(s.exercises).toHaveLength(6);
    expect((await call('POST', '/fitness/tablet/sessions', { session: 1, rpe: 9 }, null, TABLET)).status).toBe(400);
  });
});

describe('Vidéos des exercices', () => {
  it('liste et fichiers : le téléphone de la personne, ou la tablette avec elle reconnue', async () => {
    const { call, raw, sam } = await setup();
    expect((await call('GET', '/fitness/videos')).json).toEqual({ ids: ['squats'] });
    expect((await call('GET', '/fitness/videos', undefined, null, TABLET)).json).toEqual({ ids: ['squats'] });
    const video = await raw('/fitness/videos/squats');
    expect([video.status, video.headers.get('content-type'), await video.text()]).toEqual([200, 'video/mp4', 'vidéo']);
    expect(video.headers.get('cache-control')).toMatch(/^private/);
    expect((await raw('/fitness/videos/squats', null, TABLET)).status).toBe(200);
    expect((await raw('/fitness/videos/planche')).status).toBe(404);
    expect((await call('GET', '/fitness/videos', undefined, null)).status).toBe(403);
    expect((await call('GET', '/fitness/videos', undefined, sam)).status).toBe(404);
    expect((await call('GET', '/fitness/videos', undefined, 'faux', TABLET)).status).toBe(401);
    expect((await raw('/fitness/videos/squats', sam)).status).toBe(404);
  });

  it('tablette : refusées sans personne reconnue, ou à une personne sans programme', async () => {
    expect((await (await setup(null)).call('GET', '/fitness/videos', undefined, null, TABLET)).status).toBe(403);
    expect((await (await setup('sam')).raw('/fitness/videos/squats', null, TABLET)).status).toBe(404);
  });
});
