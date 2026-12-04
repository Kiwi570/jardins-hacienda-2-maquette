/* v7.23.0 · Le démarrage rend la main (étape « Solide », deuxième partie). Avant, tout le démarrage d'une page tenait
   dans une seule tâche. Il se découpe maintenant entre ses étapes, dans le même ordre, et seulement tant qu'un panneau
   couvre l'écran. Ces contrôles lisent les fichiers ; l'égalité des pages (scènes, hauteurs, ouverture, erreurs) et le
   gain sont mesurés à l'écran (voir `livraison-v7.23.0.md`). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const SOCLE = lire('assets/js/socle/index.js'), SITE = lire('assets/js/site.js');

test('le socle ne rend la main que sous un panneau, et jamais pendant l\'ouverture', () => {
  /* Découpé seulement si l'intro ou le voile couvre vraiment l'écran ; ni en mode calme, ni en secours. */
  assert.match(SOCLE, /decoupe = !etat\.calme && !html\.classList\.contains\('secours'\) && \(couvre\('\.ouverture-panneau'\) \|\| couvre\('\[data-voile\]'\)\);/);
  assert.match(SOCLE, /const couvre = \(sel\) => \{ const el = document\.querySelector\(sel\); if \(!el\) return false; const cs = getComputedStyle\(el\); return cs\.display !== 'none' && cs\.visibility !== 'hidden'; \};/);
  assert.match(SOCLE, /export async function souffler\(budget = 24\) \{\s*if \(!decoupe \|\| performance\.now\(\) - dernierSouffle < budget\) return;/);
  /* Plus aucune pause une fois les scènes rangées : l'ouverture se joue d'un trait. */
  const rangement = SOCLE.indexOf('window.ScrollTrigger.sort(); window.ScrollTrigger.refresh();'), fin = SOCLE.indexOf('decoupe = false;'), ouverture = SOCLE.indexOf('await ouvrir(o);');
  assert.ok(rangement > 0 && fin > rangement && ouverture > fin, 'ranger les scènes, couper le découpage, puis ouvrir');
  assert.doesNotMatch(SOCLE.slice(fin), /await souffler\(\)/);
});

test('le socle garde l\'ordre de ses étapes et attend la préparation du projet avant de ranger les scènes', () => {
  assert.match(SOCLE, /const etapes = \[initMesures, initDefilement, initEntete, initCalme, initTransitions, initBoucles,\s*initFormulaires, initLecture, initCompteurs, initCurseur\];/);
  assert.match(SOCLE, /for \(const f of etapes\) \{ try \{ f\(\); \} catch \(err\) \{ console\.error\('\[socle\]', f\.name, err\); \} await souffler\(\); \}/);
  const ordre = ['for (const f of etapes)', 'registerPlugin(window.ScrollTrigger)', 'effetsPrets = initEffets()', 'if (o.preparer) await o.preparer();', 'window.ScrollTrigger.sort()', 'await ouvrir(o);'].map((x) => SOCLE.indexOf(x));
  assert.ok(ordre.every((x) => x > 0), 'chaque étape est là'); assert.deepEqual([...ordre].sort((a, b) => a - b), ordre, 'dans l\'ordre d\'avant');
  /* Le repli sans planificateur du navigateur ne passe pas par un minuteur (ralenti à 4 ms après quelques appels). */
  assert.match(SOCLE, /globalThis\.scheduler\.yield\(\)\s*: new Promise\(\(suite\) => \{ if \(canal\) \{ enAttente\.push\(suite\); canal\.port2\.postMessage\(0\); \} else setTimeout\(suite, 0\); \}\)/);
});

test('le site prépare ses 63 scènes dans l\'ordre d\'avant, une à une', () => {
  const liste = SITE.slice(SITE.indexOf('const SCENES = ['), SITE.indexOf('];', SITE.indexOf('const SCENES = [')));
  /* Une seule entrée n'est pas un nom de fonction : le cadran, qui attend que la page soit prête. */
  assert.ok(liste.includes("() => quand('pret', cadranManipulable)"));
  const noms = liste.replace('const SCENES = [', '').replace("() => quand('pret', cadranManipulable)", 'CADRAN').split(',').map((x) => x.trim()).filter(Boolean);
  assert.equal(noms.length, 63);
  assert.deepEqual(noms.slice(0, 6), ['heureDArrivee', 'videos', 'voileALHeure', 'lumiere', 'passe', 'pisteTelephone']);
  assert.deepEqual(noms.slice(-4), ['CADRAN', 'garderAncre', 'rappelSoiree', 'chargerModules']);
  for (const repere of [['lieuDefile', 'feuResa'], ['feuResa', 'carteSemaine'], ['carteSemaine', 'chargerModules']]) assert.ok(noms.indexOf(repere[0]) >= 0 && noms.indexOf(repere[0]) < noms.indexOf(repere[1]), repere.join(' avant '));
  /* Chaque scène a une fonction du même nom dans le fichier. */
  for (const n of noms.filter((x) => x !== 'CADRAN')) assert.match(SITE, new RegExp(`function ${n.replace('$', '\\$')}\\(`), n);
  assert.match(SITE, /async preparer\(\) \{\s*try \{ for \(const scene of SCENES\) \{ try \{ scene\(\); \} catch \(err\) \{ console\.error\('\[site\] scène', scene\.name, err\); \} await souffler\(\); \} \}\s*finally \{ finPreparation\(\); \}/);
});

test('l\'espace et les pages du client démarrent toujours après la préparation de la page', () => {
  for (const [nom, sel] of [['espace', '[data-espace]'], ['venue', '[data-venue]'], ['reception-client', '[data-reception-client]']]) assert.ok(SITE.includes(`import('./${nom}.js?v=7').then(async (m) => { await preparation; m.init($('${sel}')); })`), nom);
  /* Jamais d'attente sans fin si la préparation échouait. */
  assert.match(SITE, /const preparation = new Promise\(\(suite\) => \{ finPreparation = suite; setTimeout\(suite, 4000\); \}\);/);
});
