// Refait les captures de la doc (docs/images/) : HomeHub lancé dans un monde fictif (scripts/docs-captures/),
// rempli de données d'exemple, photographié par Chrome sans fenêtre (protocole DevTools, sans dépendance).
// À lancer depuis le dossier du repo, après `npm run build` :
//   node scripts/docs-captures.ts            toutes les captures et la planche du design
//   node scripts/docs-captures.ts <regex>    seulement les captures dont le nom correspond (ex. « telephone »)
//   DOCS_SERVE=1 node scripts/docs-captures.ts   le monde fictif reste ouvert (http://localhost:3190), sans captures
// Chrome est cherché aux emplacements habituels ; sinon : CHROME=<chemin> node scripts/docs-captures.ts
// Rien de réel : famille de test, faux ÉcoleDirecte, faux temps réel Irigo, faux MOTIS, fausse météo pluvieuse.
import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';
import { emptyFitness, FIRST_WAVE, PALIERS, type Palier, planSession, SECOND_WAVE, type SessionNumber, weekOf } from '../shared/fitness.ts';
import { itemKey } from '../shared/drive.ts';
import { EXERCISES } from '../shared/fitness-catalogue.ts';
import { SCREEN_PROTOCOL, SCREEN_PROTOCOL_HEADER } from '../shared/screen.ts';
import { DRIVE_REFUSED_URL, driveProduct, driveUrl } from './docs-captures/fake-drive.ts';
import { BLOG_URL, COPIED_TEXT, recipeUrl, REFUSED_URL } from './docs-captures/fake-recipes.ts';
import { FAKE_SCREEN_BUS_FILE, FAKE_SCREEN_ID, FAKE_SCREEN_MODE_FILE, FAKE_SCREEN_PLAYING_FILE, FAKE_SCREEN_REMOTE_FILE, FAKE_SCREEN_REPLY_FILE, FAKE_SCREEN_TEXT_FILE, FAKE_SCREEN_TIMER_FILE, FAKE_SCREEN_TIMERS_FILE, FAKE_SCREEN_TOKEN, type FakeScreenTimer, type FakeScreenTimers, fakeScreenCountdownTv, fakeScreenTimerTv, fakeScreenTv, fakeScreenTvText } from './docs-captures/fake-screen.ts';
import { fakeScreenBusTv } from './docs-captures/fake-screen-bus.ts';
import { fakeScreenFilmTv } from './docs-captures/fake-screen-film.ts';
import { FAKE_SCREEN_RAIN_FILE, fakeScreenRainTv } from './docs-captures/fake-screen-rain.ts';
import { FAKE_SCREEN_REMINDER_FILE, fakeScreenReminderTv } from './docs-captures/fake-screen-reminder.ts';
import { fakeScreenPaused } from './docs-captures/fake-screen-pause.ts';
import { FAKE_SCREEN_MEDIA_FILE, type FakeScreenMedia, fakePhotoHtml, fakeScreenPhotoTv } from './docs-captures/fake-photo.ts';
import { fakeScreenCook, fakeScreenCookView } from './docs-captures/fake-screen-cook.ts';
import { FAKE_SCREEN_TALK_FILE, type FakeScreenTalk } from './docs-captures/fake-screen-talk.ts';
import { DOCS_BEFORE_HOLIDAYS, DOCS_HOLIDAYS, DOCS_NOW, DOCS_PHONE_POSITION, DOCS_PUBLIC_HOLIDAY, DOCS_FOOD, DOCS_FRESH, DOCS_PRODUCTS, DOCS_UNKNOWN, FAKE_PUSH_HOST } from './docs-captures/fake-world.ts';

const ROOT = resolve(import.meta.dirname, '..');
const HERE = join(ROOT, 'scripts', 'docs-captures');
const OUT = join(ROOT, 'docs', 'images');
// DOCS_PORT : autre port (une autre copie du dépôt a déjà son monde fictif ouvert sur 3190).
const PORT = Number(process.env.DOCS_PORT) || 3190;
const BASE = `http://localhost:${PORT}`;
const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

if (!existsSync(join(ROOT, 'web', 'dist', 'index.html'))) {
  console.error('Front non compilé : lancer d’abord npm run build');
  process.exit(1);
}
const chromePath = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p): p is string => !!p && existsSync(p));
if (!chromePath) {
  console.error('Chrome introuvable : CHROME=<chemin> node scripts/docs-captures.ts');
  process.exit(1);
}

// --- Dossier d'état fictif : deux téléphones reliés (jetons connus) et un relevé du NAS d'exemple, récent.
const work = mkdtempSync(join(tmpdir(), 'homehub-docs-'));
const state = join(work, 'state');
mkdirSync(state);
const TOKENS = { alex: 'docs-alex', lea: 'docs-lea', tom: 'docs-tom', sam: 'docs-sam' } as const;
const hash = (t: string) => createHash('sha256').update(t).digest('hex');
const paired = new Date(DOCS_NOW - 4 * 86_400_000).toISOString();
const seen = new Date(DOCS_NOW - 3_600_000).toISOString();
const device = (ownerId: keyof typeof TOKENS, name: string, system: string) => ({
  id: `docs-${ownerId}`, ownerId, name, system, pairedAt: paired, lastSeenAt: seen, tokenHash: hash(TOKENS[ownerId]),
});
writeFileSync(join(state, 'devices.json'), JSON.stringify({
  version: 1,
  devices: [device('alex', 'Téléphone d’Alex', 'Android 16'), device('lea', 'Téléphone de Léa', 'iOS 26')],
}));
// Télé du salon avec l'appli HomeHub TV : la fausse appli (fake-screen.ts, lancée par server.ts) se connecte avec ce jeton.
writeFileSync(join(state, 'screens.json'), JSON.stringify({
  version: 1,
  screens: [{ id: FAKE_SCREEN_ID, name: 'Télé du salon', system: 'Android 10', app: '0.69.0', pairedAt: paired, lastSeenAt: seen, tokenHash: hash(FAKE_SCREEN_TOKEN) }],
}));
// Programme de sport d'Alex : six semaines de séances (répétitions en hausse, une semaine creuse), le rythme monté de
// 35/25 à 45/15 au fil des bonnes semaines, puis le palier 2 choisi lundi : en deux temps, jambes, dos et gainage sont
// passés (« nouveau » dans la séance 3, pas encore faite), cardio, poussée et une jambe attendent. Deux séances cette
// semaine, « facile » deux fois aux pompes inclinées larges (changement proposé), tour de taille de six semaines.
const fitness = emptyFitness();
const monday = new Date(`${weekOf(new Date(DOCS_NOW))}T18:30:00`);
const at = (days: number) => new Date(monday.getTime() + days * 86_400_000).toISOString();
const done = (days: number, session: SessionNumber, rpe: number, effort: number, rest: number, ratings: Record<string, string> = {}, palier: Palier = 1) => ({
  id: `docs-${days}`, at: at(days), session, palier, effort, rest, rounds: PALIERS[palier].rounds, rpe, stopped: false, note: null,
  exercises: planSession(palier === 1 ? emptyFitness() : fitness, session).map(({ family, exercise }) => ({
    family, exercise: exercise.id, rating: (ratings[family] ?? 'ok') as 'ok', pain: null,
    // un peu plus chaque semaine : 7 répétitions (ou 15 s) il y a six semaines, 12 (ou 25 s) maintenant
    reps: Math.round((exercise.unit === 's' ? 25 : 12) * (1 + Math.min(0, days) / 100)), note: null,
  })),
});
fitness.sessions.push(
  done(-42, 1, 4, 35, 25), done(-40, 2, 3, 35, 25), done(-35, 3, 3, 35, 25), done(-33, 1, 3, 35, 25), done(-31, 2, 3, 35, 25),
  done(-21, 3, 3, 40, 20), done(-14, 1, 3, 40, 20, { gainage: 'dur' }), done(-12, 2, 2, 40, 20), done(-10, 3, 3, 40, 20),
  done(-7, 1, 2, 45, 15), done(-5, 2, 3, 45, 15, { poussee: 'facile' }), done(-3, 3, 2, 45, 15),
);
const review = (days: number, choice: 'up-same' | 'next-palier', from: { palier: Palier; effort: number; rest: number }) =>
  (fitness.reviews[weekOf(new Date(at(days - 7)))] = { at: at(days - 0.1), choice, from });
review(-28, 'up-same', { palier: 1, effort: 35, rest: 25 });
review(-7, 'up-same', { palier: 1, effort: 40, rest: 20 });
review(0, 'next-palier', { palier: 1, effort: 45, rest: 15 });
Object.assign(fitness, { palier: 2, effort: 35, rest: 15, stage: { moved: [...FIRST_WAVE], waiting: [...SECOND_WAVE], since: at(-0.1) } });
fitness.sessions.push(done(0, 1, 3, 35, 15, {}, 2), done(1, 2, 3, 35, 15, { poussee: 'facile' }, 2));
fitness.weeks = {
  [weekOf(new Date(at(-35)))]: { cardio: 30, waist: 95 }, [weekOf(new Date(at(-28)))]: { cardio: null, waist: 94.5 },
  [weekOf(new Date(at(-21)))]: { cardio: 45, waist: 94.5 }, [weekOf(new Date(at(-14)))]: { cardio: 60, waist: 94 },
  [weekOf(new Date(at(-7)))]: { cardio: 75, waist: 93.5 }, [weekOf(new Date(at(0)))]: { cardio: 40, waist: 93 },
};
writeFileSync(join(state, 'fitness.json'), JSON.stringify({ version: 1, members: { alex: fitness } }));
// Heure du coucher des enfants (fonction 16) : active, réglages par défaut (20 h 30 en période d'école).
writeFileSync(join(state, 'bedtime.json'), JSON.stringify({ version: 1, settings: { enabled: true } }));
// Sonnerie des minuteurs sur le Google Home du salon (faux appareil Cast), pour la capture des alertes télé.
writeFileSync(join(state, 'screen-alerts.json'), JSON.stringify({ version: 1, alerts: { timer: true, film: true, timerCast: 'salon' } }));
// Visage fictif d'Alex (empreinte arbitraire) : les captures du sport de la tablette s'en servent pour être reconnues.
const FACE = Array.from({ length: 128 }, (_, i) => Math.sin(i + 1));
writeFileSync(join(state, 'faces.json'), JSON.stringify({ version: 1, faces: { alex: [FACE] }, learned: {} }));
const nas = JSON.parse(readFileSync(join(ROOT, 'server', 'sources', 'fixtures', 'nas-status.json'), 'utf8'));
nas.generatedAt = new Date(DOCS_NOW - 5 * 60_000).toISOString();
writeFileSync(join(work, 'nas-status.json'), JSON.stringify(nas));
// Page de la tablette rechargée la nuit, à 03:02 (page « Le NAS ») ; les pages capturées ne le resignalent pas
// (keepTabletPage), sinon chaque capture la dirait chargée à l'instant.
const reloadedAt = new Date(DOCS_NOW);
reloadedAt.setHours(3, 2, 0, 0);
writeFileSync(join(state, 'tablet-page.json'), JSON.stringify({ page: { loadedAt: reloadedAt.toISOString(), nightly: true } }));

const children: ChildProcess[] = [];
/** Arrête Chrome et le serveur, attend qu'ils aient lâché leurs fichiers, puis efface le dossier de travail. */
async function cleanup(): Promise<void> {
  await Promise.all(children.map((c) => (c.exitCode !== null || c.signalCode !== null ? null : new Promise((r) => {
    c.once('exit', r);
    c.kill();
  }))));
  try {
    rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {
    console.warn(`Dossier de travail laissé : ${work}`);
  }
}
// En cas d'erreur, ne laisser tourner ni Chrome ni le serveur (le dossier de travail reste dans le dossier temporaire).
process.on('exit', () => {
  for (const c of children) if (c.exitCode === null) c.kill();
});

// --- Serveur : lancé à DOCS_NOW ; relancé plus loin à d'autres instants (vacances scolaires), même dossier d'état.
let server: ChildProcess | undefined;
async function startServer(now = DOCS_NOW): Promise<void> {
  // Port déjà pris (captures d'une autre copie du dépôt) : s'arrêter, sinon on écrirait dans son monde fictif.
  if (!server && (await fetch(`${BASE}/api/health`).then(() => true, () => false))) throw new Error(`port ${PORT} déjà occupé par un autre serveur HomeHub : attendre qu'il s'arrête`);
  if (server && server.exitCode === null && server.signalCode === null) await new Promise((r) => {
    server!.once('exit', r);
    server!.kill();
  });
  const child = spawn(process.execPath, [join(HERE, 'server.ts')], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(PORT),
      HOMEHUB_CONFIG: join(HERE, 'homehub.yaml'),
      HOMEHUB_STATE_DIR: state,
      HOMEHUB_NAS_STATUS: join(work, 'nas-status.json'),
      DOCS_NOW: String(now),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server = child;
  children.push(child);
  let serverLog = '';
  child.stdout?.on('data', (d) => (serverLog += d));
  child.stderr?.on('data', (d) => (serverLog += d));
  for (let i = 0; ; i++) {
    if (await fetch(`${BASE}/api/health`).then((r) => r.ok, () => false)) break;
    if (i > 60) throw new Error(`le serveur ne répond pas :\n${serverLog}`);
    await sleep(500);
  }
}
await startServer();

// --- Données d'exemple, écrites par les téléphones (un parent écrit partout, Léa sur son profil).
async function call(token: string, method: string, path: string, body?: unknown): Promise<unknown> {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    // Sans jeton : la tablette (le serveur est sur la même machine).
    headers: { ...(token && { authorization: `Bearer ${token}` }), 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${path} : ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}
const A = TOKENS.alex;
const L = TOKENS.lea;
const steps = (prefix: string, labels: string[]) => labels.map((label, i) => ({ id: `${prefix}${i}`, label, days: null }));
const ROUTINES = {
  windows: { morning: { from: '05:00', to: '11:00' }, evening: { from: '17:00', to: '23:00' } },
  members: {
    alex: { morning: [], evening: [] },
    sam: { morning: [], evening: [] },
    // « Cartable » : jours d'école seulement (du lundi au vendredi), mis de côté pendant les vacances.
    lea: { morning: [...steps('lm', ['S’habiller', 'Petit-déjeuner', 'Dents']), { id: 'lm3', label: 'Cartable', days: [1, 2, 3, 4, 5] }], evening: steps('le', ['Douche', 'Pyjama', 'Devoirs']) },
    tom: { morning: steps('tm', ['S’habiller', 'Petit-déjeuner', 'Dents']), evening: steps('te', ['Bain', 'Pyjama', 'Histoire']) },
  },
};
await call(A, 'PUT', '/routines', ROUTINES);
for (const label of ['Lait', 'Pain', 'Tomates', 'Pâtes', 'Lessive', 'Yaourts nature', 'Pommes']) await call(A, 'POST', '/lists/shopping', { label });
const day = (offset: number) => {
  const d = new Date(DOCS_NOW + offset * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
for (const task of [
  { label: 'Sortir les poubelles', ownerId: 'sam', due: day(0), repeat: { every: 1, unit: 'week' } },
  { label: 'Ranger sa chambre', ownerId: 'lea', due: day(2) },
  { label: 'Arroser les plantes', ownerId: 'tom', due: day(-1) },
  { label: 'Prendre rendez-vous chez le dentiste', ownerId: 'alex', due: null },
  { label: 'Vider le lave-vaisselle', ownerId: 'lea', due: day(0), repeat: { every: 1, unit: 'day' } },
]) await call(A, 'POST', '/lists/tasks', task);
// Un mot déjà vu par Alex : il reste en grisé sur son téléphone, avec la croix qui le supprime.
const seenNote = (await call(L, 'POST', '/notes', { to: 'alex', text: 'Tu peux me récupérer au club à 18 h ?' })) as { id: string };
await call(A, 'PUT', `/notes/${seenNote.id}/seen`);
await call(L, 'POST', '/notes', { to: 'alex', text: 'Je rentre à 17 h 30 ce soir, j’ai théâtre' });
await call(A, 'POST', '/notes', { to: 'lea', text: 'Pense à ta tenue de sport pour demain' });
await call(A, 'POST', '/notes', { to: 'famille', text: 'Pizza ce soir 🍕' });
await call(L, 'PUT', '/dashboard/lea/routine/morning-0', { done: true });
await call(L, 'PUT', '/dashboard/lea/routine/morning-1', { done: true });
await call(A, 'PUT', '/dashboard/tom/routine/morning-0', { done: true });
const timer = (await call(A, 'POST', '/timers', { label: '🍝 Cuisson', seconds: 540 })) as { id: string };
// Stock : courses rangées (produits des fausses bases, un saisi à la main), un bocal rechargé, un produit épuisé.
for (const code of Object.values(DOCS_PRODUCTS)) await call(A, 'GET', `/stock/scan/${code}`);
await call(A, 'PUT', `/stock/products/${DOCS_UNKNOWN}`, { name: 'Confiture de fraises', brand: 'Ferme des Coteaux', quantity: '370 g', category: null });
for (const [code, count, price] of [
  [DOCS_PRODUCTS.lait, 4, 1.15], [DOCS_PRODUCTS.pates, 3, 0.95], [DOCS_PRODUCTS.cafe, 2, 4.8], [DOCS_PRODUCTS.shampooing, 1, null],
  [DOCS_PRODUCTS.lessive, 1, 7.9], [DOCS_PRODUCTS.riz, 1, 2.6], [DOCS_UNKNOWN, 2, null],
] as const) await call(A, 'POST', '/stock/in', { code, count, price });
const jar = (await call(A, 'POST', '/stock/containers', { name: 'Bocal à café' })) as { id: string };
await call(A, 'POST', '/stock/out', { code: DOCS_PRODUCTS.cafe, refill: jar.id });
await call(A, 'POST', '/stock/containers', { name: 'Boîte à riz' });
// Qui a scanné : Alex et Léa par leur téléphone ; le riz sur la tablette, sans personne de reconnu (anonyme).
await call('', 'POST', '/stock/out', { code: DOCS_PRODUCTS.riz, all: true });
await call(L, 'POST', '/stock/out', { code: DOCS_PRODUCTS.lait });
// Sans code-barres : des pommes du marché (au poids), une botte de radis, une soupe faite maison.
for (const loose of [
  { name: 'Pommes', category: 'Fruits et légumes', amount: 1.2, unit: 'kg' },
  { name: 'Radis', category: 'Fruits et légumes', amount: 1, unit: 'botte' },
  { name: 'Soupe de potiron maison', category: 'Frais', amount: 1, unit: 'l' },
]) await call(A, 'POST', '/stock/loose', loose);
// Dates de péremption (aujourd'hui : jeudi 5 novembre) : yaourts jusqu'à lundi 9, jambon jusqu'à aujourd'hui, deux pots
// de crème fraîche (l'un passé d'hier, l'autre du 20), des biscottes de préférence avant le 30 ; un pot de crème
// périmé du 2 déjà jeté ce mois-ci (« 1 produit jeté (périmé) »). Les pommes, radis et la soupe (sans date) ont une
// date estimée d'après leur rayon.
for (const code of Object.values(DOCS_FRESH)) await call(A, 'GET', `/stock/scan/${code}`);
for (const [code, category] of [[DOCS_FRESH.yaourts, 'Crèmerie'], [DOCS_FRESH.creme, 'Crèmerie'], [DOCS_FRESH.jambon, 'Boucherie'], [DOCS_FRESH.biscottes, 'Épicerie']] as const) {
  const { product } = (await call(A, 'GET', `/stock/scan/${code}`)) as { product: { current: Record<string, unknown> } };
  const { name, brand, quantity } = product.current;
  await call(A, 'PUT', `/stock/products/${code}`, { name, brand, quantity, category });
}
await call(A, 'POST', '/stock/in', { code: DOCS_FRESH.creme, count: 1, date: day(-3), kind: 'dlc' });
await call(A, 'POST', '/stock/out', { code: DOCS_FRESH.creme });
for (const [code, count, date, kind] of [
  [DOCS_FRESH.yaourts, 4, day(4), 'dlc'],
  [DOCS_FRESH.jambon, 2, day(0), 'dlc'],
  [DOCS_FRESH.creme, 1, day(-1), 'dlc'],
  [DOCS_FRESH.creme, 1, day(15), 'dlc'],
  [DOCS_FRESH.biscottes, 1, day(25), 'ddm'],
] as const) await call(L, 'POST', '/stock/in', { code, count, date, kind });

// Carnet de recettes : trois recettes importées du faux site (cuisine.exemple.test), une saisie à la main ; notre
// version des galettes modifiée (astuce, beurre demi-sel corrigé à la main, ingrédients et étapes rangés en groupes).
type Imported = { recipe: { id: string; ours: { ingredients: { text: string }[]; steps: { text: string }[] } & Record<string, unknown> } };
const lentilles = ((await call(A, 'POST', '/recipes/import', { url: recipeUrl('mijote-lentilles-cookeo') })) as Imported).recipe;
const galettes = ((await call(L, 'POST', '/recipes/import', { url: recipeUrl('galettes-sarrasin') })) as Imported).recipe;
await call(A, 'POST', '/recipes/import', { url: `Regarde ça : ${recipeUrl('riz-saute-legumes')}` });
await call(A, 'PUT', `/recipes/${galettes.id}`, {
  content: {
    ...galettes.ours,
    ingredients: [
      ...galettes.ours.ingredients.map((l) =>
        l.text.startsWith('Beurre') ? { ...l, text: 'Beurre demi-sel pour la poêle', name: 'beurre demi-sel', manual: true, section: 'Pour la cuisson' } : { ...l, section: 'Pour la pâte' },
      ),
      { text: '50 g de gruyère râpé', section: 'Pour la cuisson' },
    ],
    steps: galettes.ours.steps.map((s, i) => ({ ...s, section: i < 3 ? 'La pâte, la veille' : 'Cuisson' })),
    tips: 'La pâte est meilleure préparée la veille. Garniture du dimanche : jambon, emmental et un œuf au plat.',
  },
});
const fromBlog = (await call(A, 'POST', '/recipes/import', { url: BLOG_URL })) as { draft?: unknown };
if (!fromBlog.draft) throw new Error('import du blog : brouillon attendu');
await call(A, 'POST', '/recipes', {
  content: {
    title: 'Pâtes au thon de Sam',
    servings: 4,
    ingredients: ['400 g de pâtes', '1 boîte de thon au naturel', '1 brique de crème fraîche', '1 citron', '60 g de gruyère râpé', 'Persil'].map((text) => ({ text })),
    steps: ['Cuire les pâtes 10 minutes.', 'Mélanger le thon émietté, la crème et le jus du citron, ajouter aux pâtes égouttées.', 'Parsemer de persil.'].map((text) => ({ text })),
    tips: 'Les enfants les préfèrent sans persil.',
  },
});

// Notes de la famille : sur les galettes (une ouverte de Léa, une d'Alex, une résolue), sur le mijoté (deux ouvertes,
// rappelées dans le mode cuisine).
type Note = { id: string };
const galettesNotes = `/recipes/${galettes.id}/notes`;
const salt = (await call(A, 'POST', galettesNotes, { text: 'Moins salé la prochaine fois : beurre doux dans la pâte.' })) as Note;
await call(A, 'PATCH', `${galettesNotes}/${salt.id}`, { resolved: true });
await call(L, 'POST', galettesNotes, { text: 'Tom n’aime pas les champignons : en garder sans pour lui.' });
await call(A, 'POST', galettesNotes, { text: 'Pâte un peu épaisse : ajouter 5 cl de lait.' });
await call(A, 'POST', `/recipes/${lentilles.id}/notes`, { text: 'Moins de cumin, les enfants l’ont trouvé fort.' });
await call(L, 'POST', `/recipes/${lentilles.id}/notes`, { text: 'Super avec du riz !' });

// Menu de la semaine (celle du jeudi 5 novembre) : quatre recettes, dont les pâtes au thon de mardi, pas encore notées
// cuisinées (rappel discret sur l'accueil et dans le menu) ; trois produits du placard
// reliés aux ingrédients (lentilles en stock en quantité suffisante, carottes au kilo contre des carottes à la pièce :
// à vérifier, et un seul paquet de gruyère râpé, qui s'utilise en plusieurs fois, pour les galettes et les pâtes :
// « à vérifier au placard », 160 g arrondis à un paquet de 200 g), les coquillettes et le thon (deviné d'après sa
// catégorie Open Food Facts) encore à relier ; les œufs cochés
// « j'en ai déjà ». « Lait » et « Pâtes » sont déjà sur la liste, écrits à la main : ils l'emportent sur les lignes du menu.
type Summary = { id: string; title: string };
const carnet = ((await call(A, 'GET', '/recipes')) as { recipes: Summary[] }).recipes;
const recipeId = (start: string) => carnet.find((r) => r.title.startsWith(start))!.id;
const WEEK = '2026-11-02';
for (const [start, people, day] of [
  ['Mijoté', 4, '2026-11-05'],
  ['Riz sauté', 4, '2026-11-06'],
  ['Galettes', 24, '2026-11-08'],
  ['Pâtes au thon', 4, '2026-11-03'],
] as const) await call(A, 'POST', '/menu/entries', { week: WEEK, recipeId: recipeId(start), people, day });
for (const code of Object.values(DOCS_FOOD)) await call(A, 'GET', `/stock/scan/${code}`);
await call(A, 'POST', '/stock/in', { code: DOCS_FOOD.lentilles, count: 2, price: 2.1 });
await call(A, 'POST', '/stock/in', { code: DOCS_FOOD.carottes, count: 1, price: 1.6 });
await call(A, 'POST', '/stock/in', { code: DOCS_FOOD.gruyere, count: 1, price: 2.4 });
// Boîte de thon au nom sans indice : proposée pour le thon d'après sa catégorie Open Food Facts, pas encore reliée.
await call(A, 'POST', '/stock/in', { code: DOCS_FOOD.thon, count: 2, price: 1.9 });
await call(A, 'PUT', `/menu/links/${DOCS_FOOD.gruyere}`, { link: { key: 'gruyere', name: 'gruyère', per: { quantity: 200, unit: 'g' } } });

await call(A, 'PUT', `/menu/links/${DOCS_FOOD.lentilles}`, { link: { key: 'lentille-verte', name: 'lentille verte', per: { quantity: 500, unit: 'g' } } });
await call(A, 'PUT', `/menu/links/${DOCS_FOOD.carottes}`, { link: { key: 'carotte', name: 'carotte', per: { quantity: 1, unit: 'kg' } } });
await call(A, 'PUT', '/menu/have', { week: WEEK, key: 'oeuf', have: true });

// Drive : Courses U et un magasin d'exemple ; produits retenus (fiches inventées, lues sur le faux site) pour le gruyère
// (avec un secours, le grand paquet), les oignons et la lessive. Le thon reste à relier (capture du partage).
await call(A, 'PUT', '/drive/settings', { enseigne: 'coursesu', store: { name: 'Super U Exemple', url: null } });
for (const [label, slug, role] of [
  ['Gruyère', 'gruyere-rape-exemple', 'preferred'],
  ['Gruyère', 'gruyere-rape-grand-exemple', 'fallback'],
  ['Oignon', 'oignons-jaunes-exemple', 'preferred'],
  ['Lessive', 'lessive-liquide-exemple', 'preferred'],
] as const) {
  const { product } = (await call(A, 'POST', '/drive/read', { url: driveUrl(slug) })) as { product: Record<string, unknown> };
  await call(A, 'PUT', '/drive/choices', { key: itemKey({ label }), label, role, product: { ...product, source: 'page' } });
}
// Panier en cours : la lessive est déjà mise au panier de l'enseigne (marquée « au drive » dans les courses).
{
  const { shopping } = (await call(A, 'GET', '/lists')) as { shopping: { id: string; label: string }[] };
  const lessive = shopping.find((i) => i.label.startsWith('Lessive'));
  if (lessive) await call(A, 'PUT', `/drive/basket/${lessive.id}`, { in: true });
  // Compte rendu de l'extension « Remplir le panier » recollé : prix vus sur les fiches de la lessive (déjà au panier)
  // et du gruyère, que l'extension a trouvé en rupture : il reste dans la liste, signalé, avec son secours (le grand
  // paquet) proposé en remplacement, jamais pris d'office.
  const gruyere = shopping.find((i) => i.label.startsWith('Gruyère'));
  const seen = (slug: string, itemId: string, status: string, count: number, price: number, note: string | null = null) => ({ itemId, ...driveProduct(slug), status, count, ean: null, price, note });
  if (lessive && gruyere) {
    await call(A, 'POST', '/drive/report', {
      kind: 'homehub-drive-report', version: 1, enseigne: 'coursesu', at: new Date(DOCS_NOW).toISOString(), stop: null,
      lines: [seen('lessive-liquide-exemple', lessive.id, 'already', 1, 7.9), seen('gruyere-rape-exemple', gruyere.id, 'skipped', 0, 2.35, 'Indisponible au magasin choisi')],
    });
  }
}

// DOCS_SERVE=1 : pas de captures, le monde fictif reste ouvert sur BASE (essais à la main) jusqu'à Ctrl+C.
if (process.env.DOCS_SERVE) {
  await call(A, 'DELETE', `/timers/${timer.id}`);
  console.log(`Monde fictif sur ${BASE} (Ctrl+C pour arrêter)`);
  await new Promise((r) => process.once('SIGINT', r));
  await cleanup();
  process.exit(0);
}

// --- Chrome sans fenêtre, piloté par le protocole DevTools (WebSocket natif de Node).
const chrome = spawn(chromePath, [
  '--headless=new', `--remote-debugging-port=${PORT + 1}`, `--user-data-dir=${join(work, 'chrome')}`,
  '--no-first-run', '--hide-scrollbars', '--lang=fr-FR', '--force-color-profile=srgb',
  // Fausse caméra (mire animée) et faux micro, autorisés seulement pour le scanner du téléphone (voir `camera`) et la
  // caméra en direct. Candidats WebRTC sans nom mDNS : la tablette et le téléphone se joignent sur la même machine.
  '--use-fake-device-for-media-stream', '--disable-features=WebRtcHideLocalIpsWithMdns', 'about:blank',
], { stdio: 'ignore' });
children.push(chrome);
let wsUrl = '';
for (let i = 0; !wsUrl; i++) {
  if (i > 60) throw new Error('Chrome ne répond pas');
  await sleep(250);
  wsUrl = await fetch(`http://127.0.0.1:${PORT + 1}/json/version`).then((r) => r.json()).then((j) => j.webSocketDebuggerUrl, () => '');
}
const socket = new WebSocket(wsUrl);
await new Promise((r) => socket.addEventListener('open', r, { once: true }));
type Message = { id?: number; method?: string; sessionId?: string; result?: unknown; error?: unknown };
let nextId = 1;
const pending = new Map<number, { res: (v: any) => void; rej: (e: Error) => void }>();
const listeners: ((m: Message) => void)[] = [];
socket.addEventListener('message', (e) => {
  const m = JSON.parse(String(e.data)) as Message;
  const p = m.id === undefined ? undefined : pending.get(m.id);
  if (p) {
    pending.delete(m.id!);
    if (m.error) p.rej(new Error(JSON.stringify(m.error)));
    else p.res(m.result);
  } else for (const l of listeners) l(m);
});
const send = (method: string, params: object = {}, sessionId?: string): Promise<any> =>
  new Promise((res, rej) => {
    const id = nextId++;
    pending.set(id, { res, rej });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });

type Metrics = { width: number; height: number; deviceScaleFactor: number; mobile: boolean };
const TABLET: Metrics = { width: 1280, height: 800, deviceScaleFactor: 1.5, mobile: false };
const PHONE: Metrics = { width: 390, height: 844, deviceScaleFactor: 2, mobile: true };
/** WebView d'une télé Full HD : 960 × 540 px CSS, densité 2. */
const TV_SCREEN: Metrics = { width: 960, height: 540, deviceScaleFactor: 2, mobile: false };
/** Instant de départ de l'horloge du navigateur : celui du serveur en cours. */
let browserNow = DOCS_NOW;
const fakeClock = () => `(() => {
  const offset = ${browserNow} - Date.now(); const R = Date;
  class F extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + offset); } static now() { return R.now() + offset; } }
  globalThis.Date = F; })();`;
/** Le chargement de chaque page capturée n'est pas signalé : la page « Le NAS » garde le rechargement de la nuit. */
const keepTabletPage = `{ const f = globalThis.fetch; globalThis.fetch = (url, init = {}) =>
  String(url).endsWith('/api/nas/tablet-page') ? Promise.resolve(new Response('{}', { headers: { 'content-type': 'application/json' } })) : f(url, init); }`;
const asPhone = (ownerId: keyof typeof TOKENS) =>
  `localStorage.setItem('homehub.phone', JSON.stringify({ token: '${TOKENS[ownerId]}', ownerId: '${ownerId}' }));`;

/** Onglet ouvert sur `url` (avec l'horloge fictive et `init` avant le chargement), à capturer puis fermer. */
async function openTarget(url: string, metrics: Metrics, init = '') {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', metrics, sessionId);
  await send('Emulation.setTimezoneOverride', { timezoneId: 'Europe/Paris' }, sessionId);
  await send('Page.addScriptToEvaluateOnNewDocument', { source: fakeClock() + keepTabletPage + init }, sessionId);
  const loaded = new Promise<void>((r) => listeners.push((m) => m.sessionId === sessionId && m.method === 'Page.loadEventFired' && r()));
  await send('Page.navigate', { url }, sessionId);
  await loaded;
  return {
    evaluate: (expression: string) => send('Runtime.evaluate', { expression, returnByValue: true }, sessionId),
    async capture(name: string) {
      const { data } = await send('Page.captureScreenshot', { format: 'png' }, sessionId);
      writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, 'base64'));
      console.log(`docs/images/${name}.png`);
    },
    /** La page en JPEG, sans l'écrire (photo inventée du partage vers la télé). */
    jpeg: async () => Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 }, sessionId)).data, 'base64'),
    close: () => send('Target.closeTarget', { targetId }),
  };
}

async function shoot(name: string, url: string, metrics: Metrics, { init = '', after = '', wait = 3000, settle = 1000, camera = false } = {}) {
  if (only && !only.test(name)) return;
  if (camera) await send('Browser.grantPermissions', { origin: BASE, permissions: ['videoCapture'] });
  const target = await openTarget(url, metrics, init);
  await sleep(wait);
  if (after) {
    await target.evaluate(after);
    await sleep(settle);
  }
  await target.capture(name);
  await target.close();
  if (camera) await send('Browser.resetPermissions');
}

mkdirSync(OUT, { recursive: true });
// L'accueil avec un minuteur en cours ; les autres pages sans (il cacherait le bas de l'écran).
await shoot('tablette-accueil', `${BASE}/`, TABLET);
await call(A, 'DELETE', `/timers/${timer.id}`);
/** Ouvre la fiche d'un exercice depuis la liste de la séance (bouton qui commence par son nom). */
const openExercise = (name: string) => `[...document.querySelectorAll('button.thumbed')].find((b) => b.textContent.trim().startsWith('${name}'))?.click()`;
const click = (label: string) => `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '${label}')?.click()`;
for (const [name, path] of [
  ['tablette-dashboard', '/p/lea'],
  ['tablette-dashboard-famille', '/p/famille'],
  ['tablette-semaine', '/semaine'],
  ['tablette-meteo', '/meteo'],
  ['tablette-listes', '/listes'],
  ['tablette-stock', '/stock'],
  ['tablette-transports', '/transports'],
  ['tablette-telephones', '/telephones'],
  ['tablette-nas', '/nas'],
] as const) await shoot(name, BASE + path, TABLET);
// Écran de veille de la télé (appli HomeHub TV, fonction 8) : la page /ecran telle que la WebView de HomeHubDream
// l'ouvre, avec le jeton de la télé fictive.
await shoot('tele-ecran-veille', `${BASE}/ecran#token=${FAKE_SCREEN_TOKEN}`, TV_SCREEN);
// Ajout d'un produit sans code-barres sur la tablette : des œufs de la ferme, 6 pièces, rayon Frais (non validé).
const typeInto = (selector: string, text: string) =>
  `{ const i = document.querySelector('${selector}'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '${text}'); i.dispatchEvent(new Event('input', { bubbles: true })); }`;
await shoot('tablette-stock-sans-code-barres', `${BASE}/stock`, TABLET, {
  after: `${click('Sans code-barres')}; setTimeout(() => { ${typeInto('[role=dialog] input[required]', 'Œufs de la ferme')} ${typeInto('[role=dialog] input[inputmode=decimal]', '6')} ${click('pièces')}; ${click('Frais')}; document.activeElement?.blur(); }, 300)`,
});
// Drive, étape 2 : « Remplir le panier » sur la tablette (ouvert depuis les courses).
await shoot('tablette-drive-panier', `${BASE}/listes`, TABLET, { after: click('Remplir le panier') });
await shoot('tablette-routines', `${BASE}/routines`, TABLET, { after: click('Léa') });
// Rappels sur la télé, en bas de la page Téléphones (la page défile).
await shoot('tablette-alertes-tele', `${BASE}/telephones`, TABLET, { after: `document.querySelector('.alerts')?.scrollIntoView({ block: 'center' })` });
await shoot('tablette-rappels-tele', `${BASE}/telephones`, TABLET, { after: `document.querySelector('.reminders')?.scrollIntoView({ block: 'end' })` });
// Heure du coucher des enfants, tout en bas de la même page.
await shoot('tablette-coucher', `${BASE}/telephones`, TABLET, { after: `document.querySelector('.bedtime')?.scrollIntoView({ block: 'end' })` });
// Réglage des vacances scolaires : académie de Nantes (celle du YAML fictif) et aperçu de ses prochaines vacances.
await shoot('tablette-vacances-reglages', `${BASE}/vacances`, TABLET);
// Sport de la tablette, Alex reconnu (pas de caméra sans fenêtre : la session ouverte par son visage fictif est
// présentée avec chaque requête, comme le ferait la reconnaissance).
const { token: faceToken } = (await (await fetch(`${BASE}/api/faces/identify`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ embedding: FACE, real: 1, live: 1 }),
})).json()) as { token: string };
const asAlexAtTablet = `{ const f = globalThis.fetch; globalThis.fetch = (url, init = {}) =>
  f(url, String(url).includes('/api/') ? { ...init, headers: { ...init.headers, 'X-Actor-Session': '${faceToken}' } } : init); }`;
// Enregistrement automatique d'un réglage : Pyjama retiré le samedi, « Enregistré » dans le titre de la carte. Le
// front attend un visage reconnu par la caméra (absente sans fenêtre) : il se croit ici sur un téléphone, et la
// session du visage fictif d'Alex (un parent) porte l'écriture côté serveur. La routine est remise ensuite.
const asPhoneLikeAlex = `${asAlexAtTablet} { const g = globalThis.fetch; globalThis.fetch = async (url, init) => {
  const res = await g(url, init);
  if (!String(url).endsWith('/api/me')) return res;
  return new Response(JSON.stringify({ ...(await res.json()), kiosk: false }), { headers: { 'content-type': 'application/json' } });
}; }`;
await shoot('tablette-routines-enregistre', `${BASE}/routines`, TABLET, {
  init: asPhoneLikeAlex,
  after: `${click('Léa')}; setTimeout(() => document.querySelector('[aria-label="Pyjama le samedi"]')?.click(), 300)`,
  settle: 2500,
});
await call(A, 'PUT', '/routines', ROUTINES);
await shoot('tablette-sport', `${BASE}/sport/p/alex`, TABLET, { init: asAlexAtTablet });
// Vie scolaire de Léa sur le dashboard d'Alex reconnu (notes, retard à justifier, messages non lus), puis son détail.
await shoot('tablette-dashboard-parent', `${BASE}/p/alex`, TABLET, { init: asAlexAtTablet });
await shoot('tablette-vie-scolaire', `${BASE}/p/alex`, TABLET, { init: asAlexAtTablet, after: `document.querySelector('.school-life')?.click()` });
// Séance guidée : échauffement passé, premier effort.
await shoot('tablette-seance', `${BASE}/seance/p/alex`, TABLET, {
  init: asAlexAtTablet,
  after: `for (let i = 0; i < 5; i++) ${click('Passer')}`,
});
// Exercice d'un côté puis de l'autre (montées genou levé, 35 s), juste après la mi-temps : « Change de côté ! ».
await shoot('tablette-seance-cote', `${BASE}/seance/p/alex`, TABLET, {
  init: asAlexAtTablet,
  after: `for (let i = 0; i < 7; i++) ${click('Passer')}`,
  settle: 18_600,
});
// Séance guidée avec une vidéo d'exercice : vidéo factice (voir withFakeVideos) pour la marche sur place, première
// étape de l'échauffement ; elle passe en boucle à la place du bonhomme.
if (!only || only.test('tablette-seance-video')) {
  await withFakeVideos(['marche-sur-place'], () => shoot('tablette-seance-video', `${BASE}/seance/p/alex`, TABLET, { init: asAlexAtTablet, settle: 4000 }));
}
// Dates de péremption : le filtre « À consommer » (tablette, téléphone d'Alex) et le réglage des seuils et des durées.
const stockFilter = (label: string) => `[...document.querySelectorAll('.filters button')].find((b) => b.textContent.startsWith('${label}'))?.click()`;
await shoot('tablette-stock-a-consommer', `${BASE}/stock`, TABLET, { after: stockFilter('À consommer') });
await shoot('tablette-stock-dates-reglage', `${BASE}/stock`, TABLET, {
  after: `[...document.querySelectorAll('h2')].find((h) => h.textContent === 'Dates de péremption')?.scrollIntoView({ block: 'center' }); ${click('Régler')}`,
});
await shoot('telephone-stock-a-consommer', `${BASE}/m/stock`, PHONE, { init: asPhone('alex'), after: stockFilter('À consommer') });
// Scanner (pas de caméra sans fenêtre : codes saisis à la main) : un produit rangé, puis le café, transvasé d'habitude.
const typeCode = (code: string) => `{
  const input = document.querySelector('input[placeholder="Code-barres à la main"]');
  input.value = '${code}';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.form.requestSubmit();
}`;
const pause = 'await new Promise((r) => setTimeout(r, 250));';
await shoot('tablette-scanner', `${BASE}/scanner`, TABLET, {
  after: `(async () => { ${typeCode(DOCS_PRODUCTS.pates)} ${pause} ${click('Jeté / épuisé')}; ${pause} ${typeCode(DOCS_PRODUCTS.cafe)} })()`,
});
// Recettes : carnet, fiche, mode cuisine (tablette) ; carnet, fiche, notre version et import partagé (téléphone).
await shoot('tablette-recettes', `${BASE}/recettes`, TABLET);
await shoot('tablette-recette', `${BASE}/recette/${galettes.id}`, TABLET);
await shoot('tablette-recette-cuisine', `${BASE}/recette/${lentilles.id}/cuisine`, TABLET, { after: click('Suivante') });
// Minuteur du mode cuisine qui sonne, touché trois fois « +1 min » : la sonnerie s'est arrêtée, relance de 3 min dans
// quelques secondes (barre qui se vide). L'horloge du navigateur suit celle du serveur (le minuteur doit y être fini
// aussi) ; la relance faite, tout est arrêté (le minuteur cacherait le bas des captures suivantes).
if (!only || only.test('tablette-recette-cuisine-minuteur')) {
  await call(A, 'POST', '/timers', { label: 'Cuisson · étape 2', seconds: 10 });
  await sleep(11_000);
  browserNow = Date.parse(((await (await fetch(`${BASE}/api/health`)).json()) as { time: string }).time);
  const plusOne = `[...document.querySelectorAll('.ringing button')].find((b) => b.textContent.trim() === '+ 1 min')?.click()`;
  await shoot('tablette-recette-cuisine-minuteur', `${BASE}/recette/${lentilles.id}/cuisine`, TABLET, {
    after: `${plusOne}; setTimeout(() => { ${plusOne} }, 200); setTimeout(() => { ${plusOne} }, 400)`,
    settle: 1600,
  });
  browserNow = DOCS_NOW;
  await sleep(6_000);
  for (const t of (await call(A, 'GET', '/timers')) as { id: string }[]) await call(A, 'DELETE', `/timers/${t.id}`);
}
// Menu de la semaine : recettes par jour et courses du menu (tablette, téléphone), ajout d'une recette (personnes et
// jour), et les produits du stock à relier aux ingrédients.
await shoot('tablette-menu', `${BASE}/menu`, TABLET);
await shoot('telephone-menu', `${BASE}/m/menu`, PHONE, { init: asPhone('alex') });
// Gruyère « à vérifier au placard » (un paquet peut-être entamé), vu par Léa : lecture seule, sans les boutons.
await shoot('telephone-menu-placard', `${BASE}/m/menu`, PHONE, {
  init: asPhone('lea'),
  after: `document.querySelector('.check')?.scrollIntoView({ block: 'start' })`,
});
await shoot('telephone-menu-ajout', `${BASE}/m/menu`, PHONE, {
  init: asPhone('alex'),
  after: `${click('Recette')}; setTimeout(() => [...document.querySelectorAll('[role=dialog] button')].find((b) => b.textContent.includes('Galettes'))?.click(), 300)`,
});
await shoot('telephone-menu-stock', `${BASE}/m/menu`, PHONE, {
  init: asPhone('alex'),
  // Ouvre « Stock et ingrédients » et descend aux produits déjà reliés (gruyère : « s'utilise en plusieurs fois »).
  after: `[...document.querySelectorAll('button')].find((b) => b.textContent.includes('à relier'))?.click(); setTimeout(() => [...document.querySelectorAll('[role=dialog] h3')].find((h) => h.textContent.includes('Déjà reliés'))?.scrollIntoView({ block: 'start' }), 400)`,
});
// Propositions à confirmer : le thon (« Miettes au naturel ») deviné d'après sa catégorie Open Food Facts.
await shoot('telephone-menu-stock-categorie', `${BASE}/m/menu`, PHONE, {
  init: asPhone('alex'),
  after: `[...document.querySelectorAll('button')].find((b) => b.textContent.includes('à relier'))?.click(); setTimeout(() => [...document.querySelectorAll('[role=dialog] h3')].find((h) => h.textContent.includes('À confirmer'))?.scrollIntoView({ block: 'start' }), 400)`,
});
await shoot('telephone-recettes', `${BASE}/m/recettes`, PHONE, { init: asPhone('alex') });
await shoot('telephone-recette', `${BASE}/m/recette/${lentilles.id}`, PHONE, { init: asPhone('alex') });
// Notes de la famille sur les galettes, vues par Léa : les siennes se modifient, celles d'Alex se lisent seulement.
await shoot('telephone-recette-notes', `${BASE}/m/recette/${galettes.id}`, PHONE, {
  init: asPhone('lea'),
  after: `document.querySelector('.notes-box')?.scrollIntoView({ block: 'start' }); ${click('1 note résolue')}`,
});
await shoot('telephone-recette-modifier', `${BASE}/m/recette/${galettes.id}/modifier`, PHONE, {
  init: asPhone('lea'),
  after: `[...document.querySelectorAll('h2, h3, legend, span, p')].find((e) => e.textContent.trim() === 'Ingrédients')?.scrollIntoView()`,
});
// Groupes des étapes dans notre version : titres modifiables, choix du groupe de chaque étape, nouveau groupe.
await shoot('telephone-recette-groupes', `${BASE}/m/recette/${galettes.id}/modifier`, PHONE, {
  init: asPhone('lea'),
  after: `[...document.querySelectorAll('h2')].find((e) => e.textContent.trim() === 'Étapes')?.scrollIntoView()`,
});
await shoot('telephone-recette-partage', `${BASE}/partager?text=${encodeURIComponent(`Super recette ${BLOG_URL}`)}`, PHONE, {
  init: asPhone('alex'),
  wait: 4000,
  after: `document.querySelector('form button[type=submit]')?.click()`,
  settle: 2000,
});
// Site qui refuse la lecture : le refus propose le texte copié ou la page enregistrée ; le texte partagé donne l'aperçu.
await shoot('telephone-recette-refus', `${BASE}/partager?url=${encodeURIComponent(REFUSED_URL)}`, PHONE, {
  init: asPhone('alex'),
  wait: 4000,
  after: `document.querySelector('form button[type=submit]')?.click()`,
  settle: 2000,
});
await shoot('telephone-recette-texte', `${BASE}/partager?text=${encodeURIComponent(COPIED_TEXT)}`, PHONE, { init: asPhone('alex'), wait: 5000 });
await shoot('telephone-courses', `${BASE}/m`, PHONE, { init: asPhone('alex') });
// La liste de courses, descendue à la ligne du gruyère : arrondi au paquet, « à vérifier : paquet peut-être entamé ».
await shoot('telephone-courses-verifier', `${BASE}/m`, PHONE, {
  init: asPhone('alex'),
  after: `[...document.querySelectorAll('.shopping li')].find((l) => l.textContent.includes('Gruyère'))?.scrollIntoView({ block: 'center' })`,
});
// Drive : le produit retenu du gruyère (paquets, secours) ; un lien de fiche partagé, à relier à un article, puis la
// fiche lue ; une fiche que le site refuse (saisie, reprise du stock) ; les réglages (enseigne, magasin).
const productOf = (name: string) =>
  `[...document.querySelectorAll('.shopping li')].find((l) => l.textContent.includes('${name}'))?.querySelector('[aria-label^="Produit chez"]')?.click()`;
const linkTo = (name: string) => `[...document.querySelectorAll('.link-item')].find((b) => b.textContent.includes('${name}'))?.click()`;
const sharedThon = `${BASE}/partager?url=${encodeURIComponent(driveUrl('thon-naturel-exemple'))}`;
await shoot('telephone-drive-produit', `${BASE}/m`, PHONE, { init: asPhone('alex'), after: productOf('Gruyère') });
await shoot('telephone-drive-partage', sharedThon, PHONE, { init: asPhone('alex') });
await shoot('telephone-drive-fiche', sharedThon, PHONE, { init: asPhone('alex'), after: linkTo('Thon'), settle: 2500 });
await shoot('telephone-drive-refus', `${BASE}/partager?url=${encodeURIComponent(DRIVE_REFUSED_URL)}`, PHONE, { init: asPhone('alex'), after: linkTo('Lait'), settle: 2500 });
await shoot('telephone-drive-reglages', `${BASE}/m`, PHONE, {
  init: asPhone('alex'),
  after: `[...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('Drive'))?.click()`,
});
// Drive, étape 2 : « Remplir le panier » (oignons à compter en pièces, lessive déjà au panier), puis le récapitulatif ;
// sur la tablette, la même liste en grand.
await shoot('telephone-drive-panier', `${BASE}/m`, PHONE, { init: asPhone('alex'), after: click('Remplir le panier') });
// La liste de courses descendue au groupe « Au drive » (la lessive mise au panier, pas encore cochée comme achetée).
await shoot('telephone-drive-marque', `${BASE}/m`, PHONE, {
  init: asPhone('alex'),
  after: `[...document.querySelectorAll('.basket-head')].find((h) => h.textContent.includes('Au drive'))?.scrollIntoView({ block: 'center' })`,
});
await shoot('telephone-drive-recap', `${BASE}/m`, PHONE, { init: asPhone('alex'), after: `${click('Remplir le panier')}; setTimeout(() => { ${click('Récapitulatif')} }, 500)` });
// Drive : le gruyère en rupture (vu par l'extension) dans « Remplir le panier », remplacement proposé (sa fiche
// produit le dit aussi : telephone-drive-produit) ; puis la liste classique où il reste, signalé.
await shoot('telephone-drive-rupture', `${BASE}/m`, PHONE, {
  init: asPhone('alex'),
  after: `${click('Remplir le panier')}; setTimeout(() => { [...document.querySelectorAll('.drive-fill li')].find((li) => li.textContent.includes('Gruyère'))?.scrollIntoView({ block: 'center' }) }, 500)`,
});
await shoot('telephone-drive-rupture-liste', `${BASE}/m`, PHONE, {
  init: asPhone('alex'),
  after: `[...document.querySelectorAll('.product.missing')][0]?.scrollIntoView({ block: 'center' })`,
});
// Drive, étape 3 : l'onglet « Extension » (panier à copier pour l'extension, compte rendu à recoller).
await shoot('telephone-drive-extension', `${BASE}/m`, PHONE, { init: asPhone('alex'), after: `${click('Remplir le panier')}; setTimeout(() => { ${click('Extension')} }, 500)` });
await shoot('telephone-taches', `${BASE}/m/taches`, PHONE, { init: asPhone('lea') });
await shoot('telephone-agenda', `${BASE}/m/agenda`, PHONE, { init: asPhone('lea') });
await shoot('telephone-mots', `${BASE}/m/mots`, PHONE, { init: asPhone('alex') });
// Téléphone d'un parent : la vie scolaire en tête de l'agenda, puis son détail.
await shoot('telephone-agenda-parent', `${BASE}/m/agenda`, PHONE, { init: asPhone('alex') });
await shoot('telephone-vie-scolaire', `${BASE}/m/agenda`, PHONE, { init: asPhone('alex'), after: `document.querySelector('.school-life button')?.click()` });
await shoot('telephone-stock', `${BASE}/m/stock`, PHONE, { init: asPhone('alex') });
// Sans code-barres : la fiche des pommes du marché (quantité à changer, nom et rayon), sur le téléphone d'Alex.
await shoot('telephone-stock-sans-code-barres', `${BASE}/m/stock`, PHONE, {
  init: asPhone('alex'),
  after: `[...document.querySelectorAll('.products li button.name')].find((b) => b.textContent.includes('Pommes'))?.click()`,
});
await shoot('telephone-sport', `${BASE}/m/sport`, PHONE, { init: asPhone('alex') });
await shoot('telephone-sport-exercice', `${BASE}/m/sport`, PHONE, { init: asPhone('alex'), after: openExercise('Dips chaise genoux pliés') });
// Fiche d'un exercice avec une vidéo de la maison (factice ; déposée pour tout le catalogue, quel que soit l'exercice
// ouvert) : elle remplace le bonhomme, avec Pause et Ralenti.
if (!only || only.test('telephone-sport-exercice-video')) {
  await withFakeVideos(EXERCISES.map((e) => e.id), () =>
    shoot('telephone-sport-exercice-video', `${BASE}/m/sport`, PHONE, { init: asPhone('alex'), after: openExercise('Dips chaise genoux pliés'), settle: 3000 }),
  );
}
await shoot('telephone-sport-stats', `${BASE}/m/sport`, PHONE, { init: asPhone('alex'), after: click('Statistiques et tout l’historique') });
await shoot('telephone-sport-stats-progression', `${BASE}/m/sport`, PHONE, {
  init: asPhone('alex'),
  after: `${click('Statistiques et tout l’historique')}; setTimeout(() => [...document.querySelectorAll('h3')].find((h) => h.textContent === 'Temps d’effort par exercice')?.scrollIntoView(), 300)`,
});
await shoot('telephone-sport-stats-exercices', `${BASE}/m/sport`, PHONE, {
  init: asPhone('alex'),
  after: `${click('Statistiques et tout l’historique')}; setTimeout(() => [...document.querySelectorAll('h3')].find((h) => h.textContent === 'Par exercice')?.scrollIntoView(), 300)`,
});
await shoot('telephone-sport-seance', `${BASE}/m/sport`, PHONE, {
  init: asPhone('alex'),
  after: `${click('Noter la séance')}; setTimeout(() => { ${click('3Exigeant')}; document.querySelectorAll('.seg')[1].querySelectorAll('button')[2].click(); }, 300)`,
});
// Séance guidée sur la télé, lancée depuis le téléphone d'Alex (la fausse appli de fake-screen.ts ouvre la page) : le
// pilotage sur le téléphone, puis la page de la télé (WebView de l'appli), une étape d'effort en cours. La séance est
// abandonnée ensuite : les autres captures du sport retrouvent l'onglet ordinaire.
const SPORT_TV_SHOTS = ['telephone-sport-tele', 'tele-sport'];
if (!only || SPORT_TV_SHOTS.some((name) => only.test(name))) {
  await call(A, 'POST', '/fitness/screen', { screenId: FAKE_SCREEN_ID, session: 3 });
  // Échauffement passé, avance jusqu'au troisième exercice du premier tour.
  for (let i = 0; i < 9; i++) await call(A, 'POST', '/fitness/screen/command', { command: 'next' });
  await shoot('telephone-sport-tele', `${BASE}/m/sport`, PHONE, { init: asPhone('alex') });
  await shoot('tele-sport', `${BASE}/tele-sport.html#token=${FAKE_SCREEN_TOKEN}`, TV_SCREEN);
  await call(A, 'DELETE', '/fitness/screen');
}
// Réglages du programme : élastique de tirage et sans sauts cochés, séance 1 choisie (rowing à l'élastique, jumping
// jacks sans saut à la place des jumping jacks), puis la carte des réglages. En dernier : les autres captures du
// sport gardent le programme sans réglage.
if (!only || only.test('telephone-sport-reglages')) await call(TOKENS.alex, 'PUT', '/fitness/settings', { band: true, noJump: true });
await shoot('telephone-sport-reglages', `${BASE}/m/sport`, PHONE, { init: asPhone('alex'), after: click('1') });
await shoot('telephone-sport-reglages-carte', `${BASE}/m/sport`, PHONE, {
  init: asPhone('alex'),
  after: `[...document.querySelectorAll('h2')].find((h) => h.textContent === 'Réglages du programme')?.scrollIntoView({ block: 'center' })`,
});
// Scanner du téléphone, aperçu en bandeau : du riz et du lait saisis au clavier (icône dans l'aperçu), puis un faux
// lecteur voit sans fin le même paquet de pâtes, qui n'est compté qu'une fois ; le bandeau demande de le retirer.
// Le faux lecteur ne voit rien tant que `globalThis.docsCode` est vide.
const fakeDetector = `globalThis.docsCode = null;
globalThis.BarcodeDetector = class {
  static async getSupportedFormats() { return ['ean_13', 'ean_8', 'upc_a', 'upc_e']; }
  async detect() { return globalThis.docsCode ? [{ rawValue: globalThis.docsCode, format: 'ean_13' }] : []; }
};`;
const keyboard = `document.querySelector('[aria-label="Code-barres à la main"][aria-pressed]')?.click();`;
const typed = (codes: string[]) => codes.map((code) => `${typeCode(code)} ${pause} ${pause} ${pause}`).join(' ');
await shoot('telephone-scanner', `${BASE}/m/scanner`, PHONE, {
  init: asPhone('alex') + fakeDetector,
  camera: true,
  wait: 4000,
  settle: 4500,
  after: `(async () => { ${keyboard} ${pause} ${typed([DOCS_PRODUCTS.riz, DOCS_PRODUCTS.lait])} ${keyboard} globalThis.docsCode = '${DOCS_PRODUCTS.pates}'; })()`,
});
// Le QR d'une affichette « Poubelle » présenté au scanner ouvert en mode Ranger : il passe en mode Jeté / épuisé.
const fakeQrDetector = `globalThis.BarcodeDetector = class {
  static async getSupportedFormats() { return ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'qr_code']; }
  async detect() { return [{ rawValue: location.origin + '/m/scanner?mode=jete', format: 'qr_code' }]; }
};`;
await shoot('telephone-scanner-mode', `${BASE}/m/scanner`, PHONE, { init: asPhone('alex') + fakeQrDetector, camera: true, wait: 4000 });

// Télécommande de la télé (fausse appli de fake-screen.ts, qui a envoyé son état et ses applis inventées) : onglet
// Touches après « À table ! », puis onglet Applis (tiroir). En haut, « À l'écran » (fonction 18) : la série en lecture
// de la fausse télé ; puis la télé en direct, un film en pause et une appli muette (état et position seulement)
// (fake-screen-playing.json), avant de revenir à la série.
await shoot('telephone-telecommande', `${BASE}/m/tele`, PHONE, { init: asPhone('alex'), after: click('À table !'), settle: 1500 });
await shoot('telephone-telecommande-applis', `${BASE}/m/tele`, PHONE, { init: asPhone('alex'), after: click('Applis') });
for (const scenario of ['direct', 'pause', 'muet'] as const) {
  if (only && !only.test(`telephone-telecommande-${scenario}`)) continue;
  writeFileSync(join(state, FAKE_SCREEN_PLAYING_FILE), JSON.stringify({ scenario }));
  await sleep(1000);
  await shoot(`telephone-telecommande-${scenario}`, `${BASE}/m/tele`, PHONE, { init: asPhone('alex') });
  writeFileSync(join(state, FAKE_SCREEN_PLAYING_FILE), JSON.stringify({ scenario: 'serie' }));
  await sleep(1000);
}
// Coucher de ce soir dans la télécommande d'un parent, repoussé d'un quart d'heure (bandeau sur la fausse télé).
await shoot('telephone-coucher', `${BASE}/m/tele`, PHONE, { init: asPhone('alex'), after: click('Repousser +15 min'), settle: 1500 });
// La télé après « À table ! » (fonction 6) : maquette d'après ce qu'a reçu la fausse appli (pause, bandeau).
if ((!only || only.test('tele-a-table')) && existsSync(join(state, FAKE_SCREEN_REMOTE_FILE))) {
  const pausedTv = join(work, 'tele-a-table.html');
  writeFileSync(pausedTv, fakeScreenPaused(JSON.parse(readFileSync(join(state, FAKE_SCREEN_REMOTE_FILE), 'utf8'))));
  const tvPaused = await openTarget(pathToFileURL(pausedTv).href, { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  await tvPaused.capture('tele-a-table');
  await tvPaused.close();
}
// Commandes de la télé sur la tablette (fonction 6), bouton « Télé » de l'accueil. Sans caméra, personne n'est
// reconnu : la réponse de /api/screens/media est retouchée dans le navigateur pour annoncer un code parent (et, pour
// la dernière, un volume fixe, barre de son) ; « À table ! » demande alors le code parent.
const mediaAs = (patch: object) => `localStorage.removeItem('homehub.phone'); { const g = globalThis.fetch; globalThis.fetch = async (url, init) => {
  const res = await g(url, init);
  if (!String(url).endsWith('/api/screens/media')) return res;
  const body = await res.json();
  return new Response(JSON.stringify({ ...body, parentCode: true, screens: body.screens.map((s) => ({ ...s, ...${JSON.stringify(patch)} })) }), { headers: { 'content-type': 'application/json' } });
}; }`;
await shoot('tablette-tele', `${BASE}/`, TABLET, { init: mediaAs({}), after: click('Télé') });
await shoot('tablette-tele-code', `${BASE}/`, TABLET, { init: mediaAs({}), after: `${click('Télé')}; setTimeout(() => { ${click('À table !')} }, 300)` });
await shoot('tablette-tele-volume-fixe', `${BASE}/`, TABLET, { init: mediaAs({ volume: 'fixed' }), after: click('Télé') });

// Alerte du bus du matin sur la télé : Léa doit partir dans 7 min (trajet du YAML, `tvAlert: 8`, faux temps réel :
// bus dans 11 min, 4 min de marche) ; le serveur l'envoie de lui-même à la fausse télé (vérification toutes les 20 s),
// qui note le bandeau. Maquette de la télé avec ce bandeau.
if (!only || only.test('tele-bus')) {
  const busFile = join(state, FAKE_SCREEN_BUS_FILE);
  for (let i = 0; i < 90 && !existsSync(busFile); i++) await sleep(1000);
  if (existsSync(busFile)) {
    const busTv = join(work, 'tele-bus.html');
    writeFileSync(busTv, fakeScreenBusTv(JSON.parse(readFileSync(busFile, 'utf8'))));
    await shoot('tele-bus', pathToFileURL(busTv).href, { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }, { wait: 500 });
  } else console.warn('Alerte du bus non reçue par la fausse appli HomeHub TV');
}

// Rappel de la routine du soir sur la télé : l'horloge fictive marque 7 h 35, la plage du soir est avancée le temps de
// l'essai (« Essayer » de la tablette, Alex reconnu), puis les routines sont remises. Maquette de l'écran de la télé
// avec le bandeau reçu par la fausse appli.
if (!only || only.test('tele-appli-rappel')) {
  await call(A, 'PUT', '/routines', { ...ROUTINES, windows: { morning: { from: '05:00', to: '06:00' }, evening: { from: '06:00', to: '23:00' } } });
  const res = await fetch(`${BASE}/api/screens/reminders/evening-routine/test`, { method: 'POST', headers: { 'X-Actor-Session': faceToken } });
  await call(A, 'PUT', '/routines', ROUTINES);
  if (!res.ok) console.warn(`Rappel non envoyé à la fausse télé : ${res.status} ${await res.text()}`);
  const reminderTv = join(work, 'tele-rappel.html');
  writeFileSync(reminderTv, fakeScreenReminderTv(JSON.parse(readFileSync(join(state, FAKE_SCREEN_REMINDER_FILE), 'utf8'))));
  const tvReminder = await openTarget(pathToFileURL(reminderTv).href, { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  await tvReminder.capture('tele-appli-rappel');
  await tvReminder.close();
}

// Rappel de l'heure du coucher sur la télé (« Essayer le rappel » de la tablette, Alex reconnu) : maquette de l'écran
// de la télé avec le bandeau lune reçu par la fausse appli.
if (!only || only.test('tele-appli-coucher')) {
  // Le téléphone a repoussé le coucher plus haut : heure prévue rétablie d'abord.
  await fetch(`${BASE}/api/screens/bedtime/restore`, { method: 'POST', headers: { 'X-Actor-Session': faceToken } });
  const res = await fetch(`${BASE}/api/screens/bedtime/test`, { method: 'POST', headers: { 'X-Actor-Session': faceToken } });
  if (!res.ok) console.warn(`Rappel du coucher non envoyé à la fausse télé : ${res.status} ${await res.text()}`);
  const bedtimeTv = join(work, 'tele-coucher.html');
  writeFileSync(bedtimeTv, fakeScreenReminderTv(JSON.parse(readFileSync(join(state, FAKE_SCREEN_REMINDER_FILE), 'utf8'))));
  const tvBedtime = await openTarget(pathToFileURL(bedtimeTv).href, { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  await tvBedtime.capture('tele-appli-coucher');
  await tvBedtime.close();
}

// Photo partagée vers la télé (fonction 11) : une photo inventée (fake-photo.ts) partagée comme le ferait le menu
// Partager de Léa (POST /partager), la page « Montrer sur la télé », l'envoi, puis l'écran de la télé qui l'affiche.
const SHARE_SHOTS = ['telephone-tele-partage', 'telephone-tele-partage-envoye', 'tele-appli-photo'];
if (!only || SHARE_SHOTS.some((name) => only.test(name))) {
  const photoPage = join(work, 'photo.html');
  writeFileSync(photoPage, fakePhotoHtml());
  const camera = await openTarget(pathToFileURL(photoPage).href, { width: 1600, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  const photo = await camera.jpeg();
  await camera.close();
  const sharePhoto = async () => {
    const form = new FormData();
    form.set('media', new File([photo], 'IMG_20261114_163012.jpg', { type: 'image/jpeg' }));
    const res = await fetch(`${BASE}/partager`, { method: 'POST', body: form, redirect: 'manual' });
    return `${BASE}${res.headers.get('location')}`;
  };
  await shoot('telephone-tele-partage', await sharePhoto(), PHONE, { init: asPhone('lea') });
  await shoot('telephone-tele-partage-envoye', await sharePhoto(), PHONE, { init: asPhone('lea'), after: click('Montrer sur Télé du salon'), settle: 2500 });
  if (!only || only.test('tele-appli-photo')) {
    if (!existsSync(join(state, FAKE_SCREEN_MEDIA_FILE))) {
      // Sans la capture précédente, la photo n'a pas encore été envoyée : Léa l'envoie par l'API.
      const shared = new URL(await sharePhoto()).searchParams.get('media');
      await call(TOKENS.lea, 'POST', `/screens/${FAKE_SCREEN_ID}/share`, { shared });
    }
    const media = JSON.parse(readFileSync(join(state, FAKE_SCREEN_MEDIA_FILE), 'utf8')) as FakeScreenMedia;
    const tvPage = join(work, 'tele-photo.html');
    writeFileSync(tvPage, fakeScreenPhotoTv(media, readFileSync(media.file)));
    const tvPhoto = await openTarget(pathToFileURL(tvPage).href, { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await sleep(500);
    await tvPhoto.capture('tele-appli-photo');
    await tvPhoto.close();
  }
}

// Vidéo YouTube envoyée à la tablette (0.105.0) : Léa partage une vidéo depuis l'appli YouTube (lien dans le texte,
// avec `si=` et l'instant de départ), « Lire sur la tablette » ; la tablette, déjà ouverte sur l'accueil, la lance en
// grand, puis la réduit en vignette. Faux lecteur à la place de l'API IFrame : aucune requête vers YouTube.
const VIDEO_SHOTS = ['telephone-video-partage', 'telephone-video-envoyee', 'tablette-video-grand', 'tablette-video-vignette'];
if (!only || VIDEO_SHOTS.some((name) => only.test(name))) {
  const fakeYouTube = `window.YT = { Player: class {
    constructor(el, o) {
      const d = document.createElement('div');
      d.style.cssText = 'position:relative;width:100%;height:100%;overflow:hidden;container-type:size;background:radial-gradient(circle at 70% 30%, #f3c77a 0 9%, transparent 10%), linear-gradient(160deg, #24324d 0%, #5d4a73 50%, #c98257 100%);font-family:system-ui,sans-serif;color:#fff';
      d.innerHTML = '<div style="position:absolute;left:4%;top:5%;font-size:clamp(13px,2.6cqw,30px);font-weight:600;text-shadow:0 2px 8px #0008">Tuto : la pâte à crêpes</div>'
        + '<div style="position:absolute;left:0;right:0;bottom:0;height:6px;background:#fff3"><div style="width:38%;height:100%;background:#e33"></div></div>';
      el.replaceWith(d);
      this.el = d;
      setTimeout(() => { o.events?.onReady?.({ target: this, data: -1 }); o.events?.onStateChange?.({ target: this, data: 1 }); }, 50);
    }
    playVideo() {} pauseVideo() {} loadVideoById() {} destroy() { this.el.remove(); }
  } };`;
  const tablet = await openTarget(`${BASE}/`, TABLET, `localStorage.removeItem('homehub.phone'); ${fakeYouTube}`);
  await sleep(2500); // la tablette écoute
  const shared = `${BASE}/partager?text=${encodeURIComponent('Tuto : la pâte à crêpes https://youtu.be/Ex4mpleVid0?si=FauxPartage12&t=95')}`;
  await shoot('telephone-video-partage', shared, PHONE, { init: asPhone('lea') });
  await shoot('telephone-video-envoyee', shared, PHONE, { init: asPhone('lea'), after: click('Lire sur la tablette'), settle: 1500 });
  if (!only || ['tablette-video-grand', 'tablette-video-vignette'].some((name) => only.test(name))) {
    // Sans la capture précédente, Léa l'envoie par l'API.
    if (only && !only.test('telephone-video-envoyee')) await call(TOKENS.lea, 'POST', '/video/tablet', { videoId: 'Ex4mpleVid0', start: 95 });
    await sleep(1500);
    if (!only || only.test('tablette-video-grand')) await tablet.capture('tablette-video-grand');
    await tablet.evaluate(click('Réduire'));
    await sleep(1000);
    if (!only || only.test('tablette-video-vignette')) await tablet.capture('tablette-video-vignette');
  }
  await tablet.close();
}

// Mode cuisine sur la télé (fonction 13) : « Sur la télé » sur la fiche du mijoté (tablette), la fausse télé ouvre sa
// vue ; Alex avance à l'étape 4 depuis son téléphone, la télécommande lance le minuteur de 15 min (OK) ; maquette de
// la vue cuisine de la télé. Tout est arrêté ensuite (le minuteur cacherait le bas des captures suivantes).
const TV_COOK_SHOTS = ['tablette-recette-tele', 'telephone-recette-tele', 'tele-cuisine'];
if (!only || TV_COOK_SHOTS.some((name) => only.test(name))) {
  const pilot = `setTimeout(() => document.querySelector('.pilot')?.scrollIntoView({ block: 'center', inline: 'nearest' }), 1500)`;
  await shoot('tablette-recette-tele', `${BASE}/recette/${lentilles.id}`, TABLET, { after: `${click('Sur la télé')}; ${pilot}`, settle: 2500 });
  if (!(await fakeScreenCookView(BASE))) await call('', 'POST', `/screens/${FAKE_SCREEN_ID}/cook`, { recipeId: lentilles.id, index: 0 });
  await call(A, 'POST', `/screens/${FAKE_SCREEN_ID}/cook/step`, { index: 3 });
  const tvHeaders = { authorization: `Bearer ${FAKE_SCREEN_TOKEN}`, 'content-type': 'application/json', 'x-homehub-screen': '1' };
  await fetch(`${BASE}/api/screen/cook/timers`, { method: 'POST', headers: tvHeaders, body: JSON.stringify({ seconds: 900 }) });
  await shoot('telephone-recette-tele', `${BASE}/m/recette/${lentilles.id}`, PHONE, { init: asPhone('alex'), after: pilot, settle: 2000 });
  const cook = await fakeScreenCookView(BASE);
  if (cook && (!only || only.test('tele-cuisine'))) {
    const page = join(work, 'tele-cuisine.html');
    writeFileSync(page, fakeScreenCook(cook));
    const tvCook = await openTarget(pathToFileURL(page).href, { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await sleep(500);
    await tvCook.capture('tele-cuisine');
    await tvCook.close();
  }
  for (const t of cook?.timers ?? []) await call(A, 'DELETE', `/timers/${t.id}`);
  await call('', 'DELETE', `/screens/${FAKE_SCREEN_ID}/cook`);
}

// Caméra en direct : la tablette (onglet de fond, fausse caméra) diffuse vers le téléphone d'Alex, onglet Caméra ;
// capturés pendant la diffusion : le téléphone qui la montre, et le bandeau de la tablette.
const LIVE_SHOTS = ['telephone-camera', 'tablette-camera-direct', 'telephone-camera-parler', 'tablette-camera-parle', 'telephone-camera-tele', 'telephone-camera-tele-envoye', 'tele-message', 'telephone-camera-tele-reponse', 'telephone-camera-google-home', 'telephone-camera-tele-direct', 'tele-appli-parle', 'telephone-camera-tele-eteinte'];
if (!only || LIVE_SHOTS.some((name) => only.test(name))) {
  await send('Browser.grantPermissions', { origin: BASE, permissions: ['videoCapture', 'audioCapture'] });
  // Les onglets partagent le stockage : sans cela, l'appairage d'un téléphone laissé par les captures précédentes
  // ferait passer la tablette pour un téléphone, qui n'écoute pas les demandes (« Tablette injoignable »).
  const tablet = await openTarget(`${BASE}/`, TABLET, `localStorage.removeItem('homehub.phone');`);
  await sleep(3000);
  const phone = await openTarget(`${BASE}/m/camera`, PHONE, asPhone('alex'));
  for (let i = 0; i < 40; i++) {
    await sleep(500);
    const live = await phone.evaluate(`document.querySelector('.camera video')?.readyState >= 2 && !!document.querySelector('.camera .bar')`);
    if (live.result?.value) break;
  }
  await sleep(1500);
  await phone.capture('telephone-camera');
  await tablet.capture('tablette-camera-direct');
  // Alex parle (faux micro de Chrome) : la tablette sonne, puis joue sa voix et affiche « Alex parle ».
  await phone.evaluate(`[...document.querySelectorAll('.camera button')].find((b) => b.textContent.trim() === 'Parler')?.click()`);
  for (let i = 0; i < 20; i++) {
    await sleep(500);
    const talking = await tablet.evaluate(`!!document.querySelector('.live.talk') && document.querySelector('audio')?.srcObject?.getAudioTracks().length === 1`);
    if (talking.result?.value) break;
    if (i === 19) console.warn('Voix d’Alex absente sur la tablette');
  }
  await sleep(1000);
  await phone.capture('telephone-camera-parler');
  await tablet.capture('tablette-camera-parle');
  // Message écrit à la télé (fausse appli HomeHub TV de fake-screen.ts, la télé du salon est appairée) : Alex se tait,
  // écrit un message, l'envoie ; la fausse appli le garde et dit qu'il est affiché, et une maquette d'écran de télé
  // montre le bandeau de l'appli par-dessus un programme inventé.
  await phone.evaluate(`[...document.querySelectorAll('.camera button')].find((b) => b.textContent.trim() === 'Arrêter de parler')?.click()`);
  await sleep(500);
  await phone.evaluate(`(() => {
    [...document.querySelectorAll('.tv button')].find((b) => b.textContent.trim() === 'Message à la télé')?.click();
    setTimeout(() => {
      const field = document.querySelector('.tv textarea');
      field.value = 'À table dans 5 minutes ! Lavez-vous les mains 🍝';
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.blur();
      document.querySelector('.tv form').scrollIntoView({ block: 'end' });
    }, 200);
  })()`);
  await sleep(1000);
  await phone.capture('telephone-camera-tele');
  await phone.evaluate(`[...document.querySelectorAll('.tv button')].find((b) => b.textContent.trim() === 'Envoyer')?.click()`);
  for (let i = 0; i < 20 && !existsSync(join(state, FAKE_SCREEN_TEXT_FILE)); i++) await sleep(250);
  await sleep(800);
  await phone.evaluate(`document.querySelector('.tv').scrollIntoView({ block: 'end' })`);
  await sleep(300);
  await phone.capture('telephone-camera-tele-envoye');
  const tvScreen = join(work, 'tele.html');
  writeFileSync(tvScreen, fakeScreenTvText(JSON.parse(readFileSync(join(state, FAKE_SCREEN_TEXT_FILE), 'utf8'))));
  const tv = await openTarget(pathToFileURL(tvScreen).href, { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  await tv.capture('tele-message');
  await tv.close();
  // Réponse rapide (fonction 10) : sur la télé, « J'arrive » est choisi à la télécommande (la fausse appli répond) ;
  // le téléphone d'Alex l'affiche sous le compte rendu.
  writeFileSync(join(state, FAKE_SCREEN_REPLY_FILE), JSON.stringify({ reply: 'coming' }));
  for (let i = 0; i < 40; i++) {
    await sleep(250);
    const replied = await phone.evaluate(`!!document.querySelector('.tv .reply')`);
    if (replied.result?.value) break;
    if (i === 39) console.warn('Réponse de la télé absente sur le téléphone');
  }
  await phone.evaluate(`document.querySelector('.tv').scrollIntoView({ block: 'end' })`);
  await sleep(500);
  await phone.capture('telephone-camera-tele-reponse');
  // Message vocal vers le Google Home du salon (faux appareil Cast, qui télécharge le message) : Alex arrête de parler à
  // la tablette, choisit l'enceinte, enregistre deux secondes (faux micro) et envoie.
  const clickText = (text: string) => phone.evaluate(`[...document.querySelectorAll('.camera button')].find((b) => b.textContent.trim() === ${JSON.stringify(text)})?.click()`);
  await clickText('Arrêter de parler');
  await sleep(500);
  await clickText('Google Home du salon');
  await sleep(300);
  await clickText('Enregistrer un message');
  await sleep(2000);
  await clickText('Envoyer');
  for (let i = 0; i < 20; i++) {
    await sleep(500);
    const sent = await phone.evaluate(`document.querySelector('.camera [role=status]')?.textContent.includes('Message lu sur')`);
    if (sent.result?.value) break;
    if (i === 19) console.warn('Message vocal non lu par le faux Google Home');
  }
  await phone.capture('telephone-camera-google-home');
  // Parler en direct à la télé du salon (fonction 9), qui a l'appli HomeHub TV (fausse appli de fake-screen.ts) : le faux micro de Chrome part par morceaux, la fausse appli les
  // reçoit (fake-screen-talk.ts) ; capturés pendant le direct : le téléphone, puis la maquette de l'écran de la télé.
  // Avant les autres maquettes : un onglet ouvert masque le téléphone, qui coupe alors le direct (et la caméra).
  await clickText('Télé du salon');
  await sleep(300);
  await clickText('Parler en direct');
  const talkFile = join(state, FAKE_SCREEN_TALK_FILE);
  // Le fichier est réécrit par la fausse appli à chaque morceau : une lecture peut tomber en pleine écriture.
  const heard = (): FakeScreenTalk | null => {
    try {
      return JSON.parse(readFileSync(talkFile, 'utf8')) as FakeScreenTalk;
    } catch {
      return null;
    }
  };
  for (let i = 0; i < 30; i++) {
    await sleep(300);
    if ((heard()?.bytes ?? 0) > 16_000) break;
    if (i === 29) console.warn('Voix d’Alex absente sur la fausse appli HomeHub TV');
  }
  await phone.capture('telephone-camera-tele-direct');
  await clickText('Arrêter de parler');
  await sleep(500);
  const talkTv = join(work, 'tele-appli-parle.html');
  writeFileSync(talkTv, fakeScreenTv({ title: heard()?.title ?? 'Alex vous parle', bytes: 0 }));
  const tvTalk = await openTarget(pathToFileURL(talkTv).href, { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  await tvTalk.capture('tele-appli-parle');
  await tvTalk.close();
  // La télé se met en veille (fausse appli : écran éteint annoncé à HomeHub) : l'onglet le dit, « Parler en direct »
  // est grisé (plus de message enregistré vers la télé ni de secours sur le Google Home depuis 0.97.0).
  writeFileSync(join(state, FAKE_SCREEN_MODE_FILE), JSON.stringify({ mode: 'veille' }));
  await sleep(1000);
  await phone.evaluate('location.reload()');
  for (let i = 0; i < 40; i++) {
    await sleep(500);
    const ready = await phone.evaluate(`[...document.querySelectorAll('.camera button')].some((b) => b.textContent.trim() === 'Télé du salon')`);
    if (ready.result?.value) break;
  }
  await sleep(1000);
  await clickText('Télé du salon');
  await sleep(500);
  await phone.capture('telephone-camera-tele-eteinte');
  writeFileSync(join(state, FAKE_SCREEN_MODE_FILE), JSON.stringify({ mode: 'allumee' }));
  await phone.close();
  await tablet.close();
  await send('Browser.resetPermissions');
}

// Minuteurs en cours sur la télé (fonction 3) : Alex lance « Pâtes » (9 min 05) et « Écrans » (30 min) ; la fausse appli
// HomeHub TV reçoit leur liste, la maquette d'écran montre en petit en bas à droite le plus proche et « +1 ». Arrêtés
// sur la tablette : la liste reçue se vide.
if (!only || only.test('tele-minuteur-decompte')) {
  const timersFile = join(state, FAKE_SCREEN_TIMERS_FILE);
  const received = () => (existsSync(timersFile) ? (JSON.parse(readFileSync(timersFile, 'utf8')) as FakeScreenTimers) : null);
  const pates = (await call(A, 'POST', '/timers', { label: 'Pâtes', seconds: 545 })) as { id: string };
  const ecrans = (await call(A, 'POST', '/timers', { label: 'Écrans', seconds: 1800 })) as { id: string };
  for (let i = 0; i < 40 && (received()?.timers.length ?? 0) < 2; i++) await sleep(500);
  const running = received();
  if (!running || running.timers.length < 2) console.warn('Minuteurs en cours non reçus par la fausse appli HomeHub TV');
  else {
    const countdownTv = join(work, 'tele-minuteur-decompte.html');
    writeFileSync(countdownTv, fakeScreenCountdownTv(running));
    const tv = await openTarget(pathToFileURL(countdownTv).href, { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await sleep(500);
    await tv.capture('tele-minuteur-decompte');
    await tv.close();
  }
  await call(A, 'DELETE', `/timers/${pates.id}`);
  await call(A, 'DELETE', `/timers/${ecrans.id}`);
  for (let i = 0; i < 10 && received()?.timers.length; i++) await sleep(500);
  if (received()?.timers.length) console.warn('Minuteurs en cours pas retirés de la fausse télé');
}

// Minuteur terminé sur la télé (fonction 3) : un minuteur de 10 s lancé par Alex sonne ; la fausse appli HomeHub TV
// reçoit l'alerte, la maquette d'écran montre le bandeau et son bouton « Arrêter ». Puis « Arrêter » depuis la télé
// (route de la télé, avec son jeton) arrête le minuteur partout, et le bandeau s'en va.
if (!only || only.test('tele-minuteur')) {
  const timerFile = join(state, FAKE_SCREEN_TIMER_FILE);
  const pasta = (await call(A, 'POST', '/timers', { label: 'Cuisson', seconds: 10 })) as { id: string };
  for (let i = 0; i < 40 && !existsSync(timerFile); i++) await sleep(500);
  if (!existsSync(timerFile)) console.warn('Alerte du minuteur non reçue par la fausse appli HomeHub TV');
  else {
    const alertTv = join(work, 'tele-minuteur.html');
    writeFileSync(alertTv, fakeScreenTimerTv(JSON.parse(readFileSync(timerFile, 'utf8')) as FakeScreenTimer));
    const tv = await openTarget(pathToFileURL(alertTv).href, { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await sleep(500);
    await tv.capture('tele-minuteur');
    await tv.close();
  }
  const stop = await fetch(`${BASE}/api/screen/timers/${pasta.id}/stop`, {
    method: 'POST',
    headers: { authorization: `Bearer ${FAKE_SCREEN_TOKEN}`, [SCREEN_PROTOCOL_HEADER]: String(SCREEN_PROTOCOL) },
  });
  if (stop.status !== 204) console.warn(`« Arrêter » depuis la fausse télé : HTTP ${stop.status}`);
  for (let i = 0; i < 10 && existsSync(timerFile); i++) await sleep(500);
  if (existsSync(timerFile)) console.warn('Bandeau du minuteur pas retiré de la fausse télé');
}

// Alerte pluie du matin (fausse météo : pluie vers 8 h) : le serveur l'envoie de lui-même à la fausse appli HomeHub TV,
// dans sa plage de 7 h à 8 h 30 (vérification toutes les 30 s) ; maquette de l'écran de la télé avec le bandeau.
if (!only || only.test('tele-appli-pluie')) {
  for (let i = 0; i < 160 && !existsSync(join(state, FAKE_SCREEN_RAIN_FILE)); i++) await sleep(500);
  if (!existsSync(join(state, FAKE_SCREEN_RAIN_FILE))) console.warn('Alerte pluie non reçue par la fausse appli HomeHub TV');
  else {
    const rainTv = join(work, 'tele-pluie.html');
    writeFileSync(rainTv, fakeScreenRainTv(JSON.parse(readFileSync(join(state, FAKE_SCREEN_RAIN_FILE), 'utf8'))));
    const tvRain = await openTarget(pathToFileURL(rainTv).href, { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await sleep(500);
    await tvRain.capture('tele-appli-pluie');
    await tvRain.close();
  }
}

// Frais à acheter plus tard : deux repas de la semaine prochaine, ajoutés en dernier (les autres captures gardent la
// liste sans eux). Riz sauté lundi 9 : les petits pois attendent vendredi 6 (« Demain ») ; poulet aux courgettes
// mercredi 11 : poulet, courgettes, crème et persil attendent dimanche 8 ; le riz, l'oignon et la carotte (qui se
// gardent) rejoignent la liste tout de suite.
const LATER_SHOTS = ['telephone-courses-plus-tard', 'telephone-menu-plus-tard', 'tablette-menu-plus-tard'];
if (!only || LATER_SHOTS.some((name) => only.test(name))) {
  const poulet = (await call(A, 'POST', '/recipes', {
    content: {
      title: 'Poulet aux courgettes',
      servings: 4,
      ingredients: ['4 blancs de poulet', '3 courgettes', '20 cl de crème fraîche', '1 oignon', '250 g de riz', 'Persil'].map((text) => ({ text })),
      steps: ['Dorer le poulet en morceaux avec l’oignon.', 'Ajouter les courgettes en dés, cuire 15 minutes.', 'Verser la crème, parsemer de persil ; servir avec le riz.'].map((text) => ({ text })),
    },
  })) as { id: string };
  const NEXT = '2026-11-09';
  await call(A, 'POST', '/menu/entries', { week: NEXT, recipeId: recipeId('Riz sauté'), people: 4, day: '2026-11-09' });
  await call(A, 'POST', '/menu/entries', { week: NEXT, recipeId: poulet.id, people: 4, day: '2026-11-11' });
}
const laterHead = `[...document.querySelectorAll('.basket-head')].find((h) => h.textContent.includes('plus tard'))?.scrollIntoView({ block: 'start' })`;
await shoot('telephone-courses-plus-tard', `${BASE}/m`, PHONE, { init: asPhone('alex'), after: laterHead });
const nextWeekLater = `[...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Semaine suivante')?.click(); setTimeout(() => document.querySelector('section.later')?.scrollIntoView({ block: 'start' }), 800)`;
await shoot('telephone-menu-plus-tard', `${BASE}/m/menu`, PHONE, { init: asPhone('alex'), after: nextWeekLater });
await shoot('tablette-menu-plus-tard', `${BASE}/menu`, TABLET, { after: nextWeekLater });

// « J'ai cuisiné » : les coquillettes et le thon reliés pour l'occasion (les autres captures les gardent à relier).
// Le mode cuisine des pâtes au thon finit sur le panneau (le repas de mardi est retrouvé seul), « Tout comme proposé »
// choisi ; la fiche du téléphone l'ouvre par « J'ai cuisiné », rien de choisi ; puis le repas noté cuisiné depuis le
// menu (bandeau « Annuler »), et le menu du téléphone. Tout est annulé ensuite : les captures suivantes n'en voient rien.
if (!only || only.test('cuisine-decompte') || only.test('menu-cuisine')) {
  await call(A, 'PUT', `/menu/links/${DOCS_PRODUCTS.pates}`, { link: { key: 'pate', name: 'pâtes', per: { quantity: 500, unit: 'g' } } });
  await call(A, 'PUT', `/menu/links/${DOCS_FOOD.thon}`, { link: { key: 'thon-au-naturel', name: 'thon au naturel', per: { quantity: 140, unit: 'g' } } });
}
const pates = carnet.find((r) => r.title.startsWith('Pâtes au thon'))!;
const finish = `${click('Suivante')}; setTimeout(() => { ${click('Suivante')}; setTimeout(() => { ${click('Terminé')}; setTimeout(() => { ${click('Tout comme proposé')} }, 1200) }, 300) }, 300)`;
await shoot('tablette-cuisine-decompte', `${BASE}/recette/${pates.id}/cuisine`, TABLET, { after: finish, settle: 2500 });
await shoot('telephone-cuisine-decompte', `${BASE}/m/recette/${pates.id}`, PHONE, { init: asPhone('alex'), after: click('J’ai cuisiné'), settle: 2000 });
const cookFromMenu = `${click('Cuisiné ?')}; setTimeout(() => { ${click('Tout comme proposé')}; setTimeout(() => document.querySelector('[role=dialog] footer .btn.primary')?.click(), 400) }, 1500)`;
await shoot('tablette-menu-cuisine', `${BASE}/menu`, TABLET, { after: cookFromMenu, settle: 3500 });
await shoot('telephone-menu-cuisine', `${BASE}/m/menu`, PHONE, { init: asPhone('alex') });
{
  const view = (await call(A, 'GET', `/menu?week=${WEEK}`)) as { entries: { id: string; cooked?: unknown }[] };
  for (const e of view.entries) if (e.cooked) await call(A, 'DELETE', `/menu/entries/${e.id}/cook`);
}
if (!only || only.test('cuisine-decompte') || only.test('menu-cuisine')) {
  await call(A, 'DELETE', `/menu/links/${DOCS_PRODUCTS.pates}`);
  await call(A, 'DELETE', `/menu/links/${DOCS_FOOD.thon}`);
}

// Dates de péremption au menu (ajoutées en dernier, les autres captures du carnet et du menu restent sans elles) : une
// quiche lorraine et un gâteau au yaourt au carnet, la crème, le jambon et les yaourts reliés à leurs ingrédients ;
// « À cuisiner d'abord » les propose. Le gruyère finit samedi 7 (DLC) : les galettes de dimanche portent un avertissement.
// Puis le scanner : un pot de yaourts rangé, déjà daté une fois, porte la pastille « Date ? » ; touchée, le pavé.
const EXPIRY_SHOTS = ['tablette-menu-peremption', 'tablette-scanner-peremption', 'tablette-scanner-date'];
if (!only || EXPIRY_SHOTS.some((name) => only.test(name))) {
  for (const [title, ingredients, steps] of [
    ['Quiche lorraine', ['1 pâte brisée', '200 g de jambon', '3 œufs', '20 cl de crème fraîche', '100 g de gruyère râpé'],
      ['Étaler la pâte dans le moule.', 'Battre les œufs avec la crème, ajouter le jambon et le gruyère.', 'Verser sur la pâte, cuire 35 minutes à 180 °C.']],
    ['Gâteau au yaourt', ['1 pot de yaourt nature', '3 œufs', '2 pots de farine', '1 pot de sucre', '1/2 pot d’huile'],
      ['Mélanger le yaourt, le sucre et les œufs.', 'Ajouter la farine puis l’huile.', 'Cuire 30 minutes à 180 °C.']],
  ] as const) {
    await call(A, 'POST', '/recipes', { content: { title, servings: 4, ingredients: ingredients.map((text) => ({ text })), steps: steps.map((text) => ({ text })) } });
  }
  await call(A, 'PUT', `/menu/links/${DOCS_FRESH.creme}`, { link: { key: 'creme-fraiche', name: 'crème fraîche', per: { quantity: 20, unit: 'cl' } } });
  await call(A, 'PUT', `/menu/links/${DOCS_FRESH.jambon}`, { link: { key: 'jambon', name: 'jambon', per: { quantity: 4, unit: 'piece' } } });
  await call(A, 'PUT', `/menu/links/${DOCS_FRESH.yaourts}`, { link: { key: 'yaourt-nature', name: 'yaourt nature', per: { quantity: 4, unit: 'pot' } } });
  const items = ((await call(A, 'GET', '/stock')) as { items: { product: { code: string }; lots: { id: string }[] }[] }).items;
  const gruyereLot = items.find((i) => i.product.code === DOCS_FOOD.gruyere)!.lots[0];
  await call(A, 'PUT', `/stock/lots/${gruyereLot.id}`, { date: day(2), kind: 'dlc' });
}
await shoot('tablette-menu-peremption', `${BASE}/menu`, TABLET);
await shoot('tablette-scanner-peremption', `${BASE}/scanner`, TABLET, { after: typeCode(DOCS_FRESH.yaourts) });
await shoot('tablette-scanner-date', `${BASE}/scanner`, TABLET, {
  settle: 2500,
  after: `(async () => { ${typeCode(DOCS_FRESH.yaourts)} ${pause} document.querySelector('.date-chip')?.click(); ${pause} ${pause}
    for (const d of '0911') { [...document.querySelectorAll('.keys button')].find((b) => b.textContent.trim() === d)?.click(); ${pause} } })()`,
});
// Pavé de date du téléphone : la crème datée du 12/11, puis les yaourts : « Même date : 12/11 », 09/11 tapé, les
// options rares dépliées sous « Plus » ; Passer et Enregistrer fixés en bas.
const digits = (value: string) => `for (const d of '${value}') { [...document.querySelectorAll('.keys button')].find((b) => b.textContent.trim() === d)?.click(); ${pause} }`;
await shoot('telephone-scanner-date', `${BASE}/m/scanner`, PHONE, {
  init: asPhone('alex') + fakeDetector,
  camera: true,
  wait: 4000,
  settle: 6000,
  after: `(async () => { ${keyboard} ${pause} ${typed([DOCS_FRESH.creme])} document.querySelector('.date-chip')?.click(); ${pause} ${pause} ${digits('1211')}
    ${click('Enregistrer')}; ${pause} ${pause} ${pause} ${typed([DOCS_FRESH.yaourts])} document.querySelector('.date-chip')?.click(); ${pause} ${pause}
    ${digits('0911')} [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('Plus'))?.click(); })()`,
});

// --- Vacances scolaires (calendrier d'exemple, zone B) : serveur et navigateur relancés à d'autres dates, même état.
// Lundi 7 décembre : la puce annonce les vacances de Noël ; lundi 21 décembre : vacances, plus de bus ni de cours,
// routine sans « Cartable » (jours d'école), agenda du téléphone. Mercredi 11 novembre : jour férié, traité pareil.
if (!only || only.test('vacances') || only.test('ferie')) {
  for (const [now, captures] of [
    [DOCS_BEFORE_HOLIDAYS, [['tablette-vacances-bientot', '/p/lea', TABLET, '']]],
    [DOCS_HOLIDAYS, [
      ['tablette-vacances', '/', TABLET, ''],
      ['tablette-vacances-dashboard', '/p/lea', TABLET, ''],
      ['telephone-agenda-vacances', '/m/agenda', PHONE, asPhone('lea')],
    ]],
    [DOCS_PUBLIC_HOLIDAY, [['tablette-ferie-dashboard', '/p/lea', TABLET, '']]],
  ] as const) {
    browserNow = now;
    await startServer(now);
    for (const [name, path, metrics, init] of captures) await shoot(name, BASE + path, metrics, { init });
  }
  browserNow = DOCS_NOW;
}

// Page Transports enregistrée (en dernier : le trajet de Léa vient ensuite de la page, plus du YAML) : son trajet,
// pareil à celui du YAML, avec l'alerte sur la télé 8 min avant de partir.
if (!only || only.test('tablette-transports-tele')) {
  const place = (id: string, label: string, icon: string, lat: number) => ({ id, label, icon, address: `${label}, Angers`, lat, lon: -0.55 });
  await call(A, 'PUT', '/transit/settings', {
    places: [place('maison', 'Maison', 'home', 47.47), place('college', 'Collège', 'school', 47.48)],
    commutes: {
      lea: {
        from: 'maison', to: 'college',
        route: { line: '03', origin: 'RALL', originName: 'Ralliement', destination: 'LYCE', destinationName: 'Lycée', towards: 'Lycée', headsigns: ['Lycée'], oneWay: false, rideMinutes: 12, walkFrom: 4, walkTo: 3 },
        mode: 'window', days: [1, 2, 3, 4, 5], window: { from: '07:00', to: '08:30' }, arriveBefore: 10, showBefore: 30, walkFrom: null, walkTo: null, tvAlert: 8,
      },
    },
    stops: [],
  });
  await shoot('tablette-transports-tele', `${BASE}/transports`, TABLET, {
    after: `${click('Léa')}; setTimeout(() => [...document.querySelectorAll('label')].find((l) => l.textContent.includes('Alerte sur la télé'))?.scrollIntoView({ block: 'center' }), 300)`,
  });
}

// Trajet selon l'emploi du temps calculé par MOTIS (faux MOTIS du monde fictif) : de la maison au collège, bus 3 puis
// tram A, pour arriver avant le cours de 8 h 30 ; serveur relancé à 7 h 35 pour que le bus annoncé dans 11 min par le
// faux temps réel soit celui de l'itinéraire. La page reste ensuite sur la plage horaire (captures suivantes).
if (!only || only.test('tablette-trajet-correspondance')) {
  browserNow = DOCS_NOW;
  await startServer(DOCS_NOW);
  const place = (id: string, label: string, icon: string, lat: number) => ({ id, label, icon, address: `${label}, Angers`, lat, lon: -0.55 });
  const lea = (mode: 'school' | 'window') => ({
    from: 'maison', to: 'college',
    route: { line: '03', origin: 'RALL', originName: 'Ralliement', destination: 'LYCE', destinationName: 'Lycée', towards: 'Lycée', headsigns: ['Lycée'], oneWay: false, rideMinutes: 12, walkFrom: 4, walkTo: 3 },
    mode, days: [1, 2, 3, 4, 5], window: { from: '07:00', to: '08:30' }, arriveBefore: 10, showBefore: 30, walkFrom: null, walkTo: null, tvAlert: 8,
  });
  const settings = (mode: 'school' | 'window') => ({ places: [place('maison', 'Maison', 'home', 47.47), place('college', 'Collège', 'school', 47.48)], commutes: { lea: lea(mode) }, stops: [] });
  await call(A, 'PUT', '/transit/settings', settings('school'));
  await shoot('tablette-trajet-correspondance', `${BASE}/p/lea`, TABLET);
  await call(A, 'PUT', '/transit/settings', settings('window'));
}

// Mode film (fonction 15) : allumé à la main pour la télé du salon (comme le bouton de la télécommande d'Alex) ; la
// télécommande du téléphone et le panneau Télé de la tablette le montrent ; un message écrit envoyé pendant le film
// arrive discret (fausse appli : `discreet`), en petit en bas à gauche de la maquette. Puis le mode est éteint, pour
// ne pas changer les autres captures.
const FILM_SHOTS = ['telephone-telecommande-film', 'tablette-tele-film', 'tele-film'];
if (!only || FILM_SHOTS.some((name) => only.test(name))) {
  await call(A, 'PUT', `/screens/${FAKE_SCREEN_ID}/film`, { on: true });
  await shoot('telephone-telecommande-film', `${BASE}/m/tele`, PHONE, { init: asPhone('alex'), after: `document.querySelector('.film')?.scrollIntoView({ block: 'center' })` });
  await shoot('tablette-tele-film', `${BASE}/`, TABLET, { init: mediaAs({}), after: click('Télé') });
  if (!only || only.test('tele-film')) {
    const textFile = join(state, FAKE_SCREEN_TEXT_FILE);
    rmSync(textFile, { force: true });
    await call(A, 'POST', '/tv/message', { text: 'Je descends chercher le pain, je reviens' });
    for (let i = 0; i < 20 && !existsSync(textFile); i++) await sleep(250);
    const received = existsSync(textFile) ? JSON.parse(readFileSync(textFile, 'utf8')) : null;
    if (!received?.discreet) console.warn('Message du mode film non reçu discret par la fausse appli HomeHub TV');
    if (received) {
      const filmTv = join(work, 'tele-film.html');
      writeFileSync(filmTv, fakeScreenFilmTv(received));
      await shoot('tele-film', pathToFileURL(filmTv).href, { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false }, { wait: 500 });
    }
  }
  await call(A, 'PUT', `/screens/${FAKE_SCREEN_ID}/film`, { on: false });
}

// Prochain trajet du téléphone (chantier « Prochain trajet », version 2) : la carte de l'accueil, depuis la position
// simulée du téléphone (fausse géolocalisation), avec le faux MOTIS (2 min de retard annoncées sur le bus) et, pour un
// parent, le faux TomTom. Tom (enfant) va à l'entraînement de foot de 18 h 15 au Stade (agenda d'exemple, lieu de la
// famille) : serveur relancé à 17 h 29. Alex (parent) va à la réunion parents-profs de 19 h à l'École : relancé à
// 18 h 14, ligne voiture comprise. Puis les réglages des notifications (abonnement d'exemple vers le faux service de
// push), dans le navigateur et sur un iPhone pas encore installé. Le serveur revient ensuite au jeudi 7 h 35.
// Version 2.1 : l'agenda marque les rendez-vous dont le lieu est reconnu (icône de bus) ; le toucher ouvre son trajet.
// Tom : le foot (dans les 3 h, depuis sa position). Alex : le dentiste du lendemain (adresse d'exemple trouvée par la
// fausse Géoplateforme), calculé depuis la maison, trafic habituel ; la tablette ouvre le même depuis la semaine. Les
// réglages d'Alex disent le rendez-vous que la notification surveille (la réunion de 19 h) ; ceux de Sam, pourquoi son
// théâtre de 19 h 30 n'est pas suivi (lieu « Salle des fêtes » introuvable).
const TRIP_SHOTS = [
  'telephone-trajet-enfant', 'telephone-agenda-trajet-enfant', 'telephone-trajet-rdv-enfant',
  'telephone-trajet-parent', 'telephone-agenda-trajet-parent', 'telephone-trajet-rdv-parent', 'tablette-semaine-trajet', 'tablette-tableau-trajet',
  'tablette-frise-trajet', 'tablette-frise-trajet-rdv',
  'telephone-reglages-notifications', 'telephone-reglages-reparer', 'telephone-reglages-diagnostic', 'telephone-reglages-iphone',
];
/** Touche le rendez-vous dont le bouton contient `title` (agenda du téléphone, semaine de la tablette). */
const openTrip = (title: string) => `[...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? '').startsWith(${JSON.stringify(title)}))?.click()`;
/** Lieux et trajets de la page Transports pour les captures de trajet : maison et collège, trajet de Léa ; `withTrips` : stade et école ; `pool` : centre aquatique. */
const tripPlace = (id: string, label: string, icon: string, lat: number, lon: number) => ({ id, label, icon, address: `${label}, Angers`, lat, lon });
const tripSettings = (withTrips: boolean, pool = false) => ({
  places: [
    tripPlace('maison', 'Maison', 'home', 47.47, -0.55),
    tripPlace('college', 'Collège', 'school', 47.48, -0.55),
    ...(withTrips ? [tripPlace('stade', 'Stade', 'sport', 47.455, -0.575), tripPlace('ecole', 'École', 'place', 47.49, -0.52)] : []),
    ...(pool ? [tripPlace('piscine', 'Centre aquatique', 'sport', 47.46, -0.53)] : []),
  ],
  commutes: {
    lea: {
      from: 'maison', to: 'college',
      route: { line: '03', origin: 'RALL', originName: 'Ralliement', destination: 'LYCE', destinationName: 'Lycée', towards: 'Lycée', headsigns: ['Lycée'], oneWay: false, rideMinutes: 12, walkFrom: 4, walkTo: 3 },
      mode: 'window', days: [1, 2, 3, 4, 5], window: { from: '07:00', to: '08:30' }, arriveBefore: 10, showBefore: 30, walkFrom: null, walkTo: null, tvAlert: 8,
    },
  },
  stops: [],
});
if (!only || TRIP_SHOTS.some((name) => only.test(name))) {
  const atPosition = `navigator.geolocation.getCurrentPosition = (ok) => setTimeout(() => ok({ coords: { latitude: ${DOCS_PHONE_POSITION.lat}, longitude: ${DOCS_PHONE_POSITION.lon}, accuracy: 20 }, timestamp: Date.now() }), 50);`;
  // Téléphone de Tom, appairé pour ces captures seulement (après celle de la page Téléphones).
  const devicesFile = join(state, 'devices.json');
  const current = JSON.parse(readFileSync(devicesFile, 'utf8')) as { version: 1; devices: unknown[] };
  writeFileSync(devicesFile, JSON.stringify({ ...current, devices: [...current.devices, device('tom', 'Téléphone de Tom', 'Android 15'), device('sam', 'Téléphone de Sam', 'Android 16')] }));
  const tomAt = new Date(2026, 10, 5, 17, 29).getTime();
  browserNow = tomAt;
  await startServer(tomAt);
  await call(A, 'PUT', '/transit/settings', tripSettings(true));
  await shoot('telephone-trajet-enfant', `${BASE}/m`, PHONE, { init: asPhone('tom') + atPosition, wait: 4000 });
  await shoot('telephone-agenda-trajet-enfant', `${BASE}/m/agenda`, PHONE, { init: asPhone('tom') + atPosition, wait: 4000 });
  await shoot('telephone-trajet-rdv-enfant', `${BASE}/m/agenda`, PHONE, { init: asPhone('tom') + atPosition, wait: 4000, after: openTrip('Entraînement de foot'), settle: 2500 });
  const alexAt = new Date(2026, 10, 5, 18, 14).getTime();
  browserNow = alexAt;
  await startServer(alexAt);
  await shoot('telephone-trajet-parent', `${BASE}/m`, PHONE, { init: asPhone('alex') + atPosition, wait: 4000 });
  await shoot('telephone-agenda-trajet-parent', `${BASE}/m/agenda`, PHONE, { init: asPhone('alex') + atPosition, wait: 4000 });
  await shoot('telephone-trajet-rdv-parent', `${BASE}/m/agenda`, PHONE, { init: asPhone('alex') + atPosition, wait: 4000, after: openTrip('Dentiste'), settle: 2500 });
  await shoot('tablette-semaine-trajet', `${BASE}/semaine`, TABLET, { wait: 4000, after: openTrip('Dentiste'), settle: 2500 });
  await shoot('tablette-tableau-trajet', `${BASE}/p/alex`, TABLET, { wait: 4000 });
  // Frise de Léa : à 18 h 14 ses cours sont finis, elle montre demain et sa piscine, au « Centre aquatique » (lieu
  // ajouté pour ces deux captures seulement, pour ne pas changer les autres).
  await call(A, 'PUT', '/transit/settings', tripSettings(true, true));
  await shoot('tablette-frise-trajet', `${BASE}/p/lea`, TABLET, { wait: 4000 });
  await shoot('tablette-frise-trajet-rdv', `${BASE}/p/lea`, TABLET, { wait: 4000, after: openTrip('Piscine'), settle: 2500 });
  await call(A, 'PUT', '/transit/settings', tripSettings(true));
  const pushEndpoint = `https://${FAKE_PUSH_HOST}/abonnement-exemple`;
  await call(A, 'PUT', '/push', { endpoint: pushEndpoint, keys: { p256dh: `B${'A'.repeat(86)}`, auth: 'A'.repeat(22) } });
  // Ce que dit le navigateur au diagnostic des notifications : permission, et abonnement local (adresse) ou aucun.
  const browserPush = (permission: NotificationPermission, endpoint: string | null) =>
    `Object.defineProperty(Notification, 'permission', { get: () => '${permission}' });` +
    `navigator.serviceWorker.getRegistration = async () => ({ pushManager: { getSubscription: async () => ${endpoint ? `({ endpoint: '${endpoint}' })` : 'null'} } });`;
  await shoot('telephone-reglages-notifications', `${BASE}/m/reglages`, PHONE, { init: asPhone('alex') + browserPush('granted', pushEndpoint) });
  // Même téléphone, mais le navigateur a perdu son abonnement : à réparer.
  await shoot('telephone-reglages-reparer', `${BASE}/m/reglages`, PHONE, { init: asPhone('alex') + browserPush('granted', null) });
  await shoot('telephone-reglages-diagnostic', `${BASE}/m/reglages`, PHONE, { init: asPhone('sam') + browserPush('default', null) });
  const iphone = `Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1' });`;
  await shoot('telephone-reglages-iphone', `${BASE}/m/reglages`, PHONE, { init: asPhone('lea') + iphone });
  await call(A, 'DELETE', '/push');
  await call(A, 'PUT', '/transit/settings', tripSettings(false));
  browserNow = DOCS_NOW;
  await startServer(DOCS_NOW);
}

// Carte en route (chantier « Prochain trajet », version 3) : Léa va à son cours de 8 h 30 au Collège ; serveur à 7 h 35,
// faux MOTIS (bus 3 dans 11 min, 2 min de retard annoncées, puis tram A), fond uni (pas de fichier PMTiles dans le monde
// fictif). Position simulée qui avance (fausse géolocalisation, horodatée). À pied : à 180 m de l'arrêt, horloge du
// navigateur 8 min plus tard (le bus arrive dans 5 min, estimé en approche). Dans le bus : la position part de l'arrêt
// et suit le tracé à 32 km/h, la montée est reconnue d'elle-même ; horloge 21 min plus tard, le bus (absent du faux
// flux de positions) reste en position estimée, pastille creuse, et le tram A de la correspondance est à sa position
// réelle (faux flux VehiclePositions, version 4), pastille pleine, « à 2 arrêts ».
const ROUTE_SHOTS = ['telephone-carte-a-pied', 'telephone-carte-correspondance'];
/** Fausse géolocalisation : `points` [lat, lon] émis toutes les 200 ms, horodatés à `stepSeconds` d'écart, le dernier répété. */
const movingPosition = (points: [number, number][], stepSeconds: number) => `(() => {
  const pts = ${JSON.stringify(points)}; let i = 0; const t0 = Date.now();
  navigator.geolocation.watchPosition = (ok) => setInterval(() => { const [lat, lon] = pts[Math.min(i, pts.length - 1)];
    ok({ coords: { latitude: lat, longitude: lon, accuracy: 8 }, timestamp: t0 + i * ${stepSeconds * 1000} }); i++; }, 200);
  navigator.geolocation.clearWatch = (id) => clearInterval(id); })();`;
/** Points tous les `meters` mètres le long d'une ligne brisée [lat, lon]. */
function alongLine(line: [number, number][], meters: number): [number, number][] {
  const out: [number, number][] = [line[0]];
  for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1], line[k]];
    const length = Math.hypot((b[0] - a[0]) * 110_540, (b[1] - a[1]) * 75_000);
    for (let d = meters; d <= length; d += meters) out.push([a[0] + ((b[0] - a[0]) * d) / length, a[1] + ((b[1] - a[1]) * d) / length]);
  }
  return out;
}
if (!only || ROUTE_SHOTS.some((name) => only.test(name))) {
  await call(A, 'PUT', '/transit/settings', tripSettings(false));
  await startServer(DOCS_NOW);
  const { lat, lon } = DOCS_PHONE_POSITION;
  browserNow = DOCS_NOW + 8 * 60_000;
  await shoot('telephone-carte-a-pied', `${BASE}/m/trajet`, PHONE, { init: asPhone('lea') + movingPosition(alongLine([[lat - 0.0004, lon - 0.0004], [lat, lon]], 4), 3), wait: 7000 });
  // Arrêts d'exemple du faux MOTIS : Ralliement, Place des Essais, Rue Imaginaire, puis vers Pont du Modèle.
  const bus: [number, number][] = [[47.4668, -0.557], [47.469, -0.553], [47.4712, -0.55], [47.4723, -0.549]];
  browserNow = DOCS_NOW + 21 * 60_000;
  await shoot('telephone-carte-correspondance', `${BASE}/m/trajet`, PHONE, { init: asPhone('lea') + movingPosition([bus[0], bus[0], ...alongLine(bus, 45)], 5), wait: 7000 });
  browserNow = DOCS_NOW;
}

// --- Planche du design :variables de web/src/app.css, profils de la configuration fictive.
const appCss = readFileSync(join(ROOT, 'web', 'src', 'app.css'), 'utf8');
const rootBlock = /:root\s*\{[\s\S]*?\n\}/.exec(appCss)?.[0] ?? '';
const members = (parse(readFileSync(join(HERE, 'homehub.yaml'), 'utf8')) as { members: { name: string; color: string }[] }).members
  .map(({ name, color }) => ({ name, color }));
const planche = join(work, 'planche.html');
writeFileSync(planche, readFileSync(join(HERE, 'planche.html'), 'utf8')
  .replace('/*TOKENS*/', rootBlock)
  .replace('/*MEMBERS*/[]', JSON.stringify(members)));
await shoot('planche-design', pathToFileURL(planche).href, { width: 1280, height: 1130, deviceScaleFactor: 1, mobile: false }, { wait: 500 });

await send('Browser.close').catch(() => null);
socket.close();
await cleanup();

/**
 * Vidéos d'exercices factices (balle qui rebondit sur une grille, générée par ffmpeg, rien de réel) déposées dans le
 * dossier d'état sous les noms `ids`, le temps de `run` ; ensuite retirées : les autres captures gardent le bonhomme.
 * Sans ffmpeg, la capture est sautée avec un avertissement.
 */
async function withFakeVideos(ids: readonly string[], run: () => Promise<unknown>): Promise<void> {
  const videos = join(state, 'sport-videos');
  mkdirSync(videos, { recursive: true });
  const first = join(videos, `${ids[0]}.webm`);
  const made = spawnSync('ffmpeg', [
    '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', 'color=c=0x1b2230:s=960x720:d=4:r=24,drawgrid=w=120:h=120:t=1:c=0x2a3446',
    '-f', 'lavfi', '-i', "color=c=0x5b8def:s=200x200:d=4:r=24,format=yuva420p,geq=lum='p(X,Y)':cb='p(X,Y)':cr='p(X,Y)':a='if(lt(hypot(X-100,Y-100),100),255,0)'",
    '-filter_complex', "[0][1]overlay=x='380+260*sin(2*PI*t/4)':y='260+140*abs(sin(2*PI*t/2))':shortest=1",
    '-t', '4', '-c:v', 'libvpx-vp9', '-b:v', '300k', '-pix_fmt', 'yuv420p', first,
  ]);
  try {
    if (made.status !== 0) return console.warn(`vidéo factice non générée (ffmpeg absent ?) ${made.stderr ?? ''}`);
    for (const id of ids.slice(1)) copyFileSync(first, join(videos, `${id}.webm`));
    await run();
  } finally {
    rmSync(videos, { recursive: true, force: true });
  }
}
