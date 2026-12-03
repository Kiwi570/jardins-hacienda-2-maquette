/* v7.17.1 · Sûr à montrer. Les corrections d'accessibilité relevées par l'audit du 3 décembre 2026 : ces contrôles
   lisent les fichiers pour qu'elles ne se défassent pas. La mesure à l'écran (axe-core, WCAG 2.1 AA) est jouée par le
   parcours « 2 » de l'audit. Aucune règle métier ne change dans cette version. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const INFOS = lire('source/pages/infos-pratiques.mjs'), EMPORTER = lire('source/pages/a-emporter.mjs'), ACCUEIL = lire('source/pages/accueil.mjs'), COMMUN = lire('source/gabarits/commun.mjs');
const RESA = lire('assets/js/modules/reservation-de-table/module.js'), PLAN = lire('assets/js/modules/plan-de-salle/module.js'), SITE = lire('assets/js/site.js');
const ESPACE = lire('assets/js/espace.js'), SALLE = lire('assets/js/espace-vue-salle.js'), PAGE = lire('source/pages/espace.mjs'), CSS = lire('assets/css/site.css');
/* La balise ouvrante d'un bouton repéré par un attribut ou une classe. */
const balise = (source, repere) => { const i = source.indexOf(repere); assert.notEqual(i, -1, `repère introuvable : ${repere}`); const d = source.lastIndexOf('<', i); return source.slice(d, source.indexOf('>', i) + 1); };

test('Infos pratiques : chaque point du plan du domaine a un nom', () => {
  const b = balise(INFOS, 'data-plan-point=');
  assert.match(b, /aria-label="\$\{c\.s\(`receptions\.plan\.\$\{p\.cle\}\.nom`\)\}"/);
});

test('le nom lu à voix haute commence par le texte affiché : pas d\'étiquette qui remplace le texte du bouton', () => {
  /* Réserver : les jours du calendrier court. */
  assert.match(RESA, /<span class="sr-only">\$\{echap\(etiquette\)\}/);
  assert.match(CSS, /\.resa \.sr-only \{[^}]*position: absolute/);
  /* Réserver : les filtres de zone du plan de salle. */
  assert.match(PLAN, /<span class="pds__filtre-nb"><\/span><span class="visuellement-cache"><\/span>/);
  assert.doesNotMatch(PLAN.split('\n').find((l) => l.includes('pds__filtre-nb"></span>')), /setAttribute\('aria-label'/);
  /* À emporter : les cases du calendrier de l'avent, à la génération et au rafraîchissement. */
  assert.doesNotMatch(balise(EMPORTER, 'data-avent-jour='), /aria-label/);
  assert.doesNotMatch(balise(SITE, 'data-avent-jour='), /aria-label/);
  /* Accueil : les catégories du déjeuner. */
  assert.doesNotMatch(balise(ACCUEIL, 'data-dej-aller='), /aria-label/);
  /* Espace : les tables du plan, dont le nom complet est lu avant le texte affiché. */
  assert.match(SALLE, /<span class="visuellement-cache" data-table-dit>\$\{e\(dit\)\}\. <\/span>/);
  /* Espace, démonstration : le bouton « + 15 min » garde son texte visible au début de son nom. */
  assert.match(balise(ESPACE, 'data-scene-avancer '), /aria-label="\+ 15 min : avancer de 15 minutes"/);
});

test('les bandes d\'avis qui défilent se parcourent au clavier, et le focus s\'y voit', () => {
  assert.match(ACCUEIL, /class="avis-defile__rang\$\{[^}]*\}" tabindex="0" role="group" aria-label="Avis des clients, rangée \$\{k \+ 1\}"/);
  assert.match(CSS, /\.avis-defile__rang:focus-visible \{ outline: 3px solid/);
});

test('la barre fixe du téléphone est un repère de navigation nommé', () => {
  assert.match(COMMUN, /<div data-barre-fixe role="navigation" aria-label="Appeler ou réserver">/);
});

test('l\'espace ouvert en démonstration ne montre pas l\'écran d\'entrée un instant (pas de saut d\'écran)', () => {
  const script = PAGE.split('\n').find((l) => l.includes("classList.add('esp-dedans')"));
  assert.ok(script, 'le script d\'ouverture existe');
  assert.match(script, /demo=\[a-z0-9-\]\{1,24\}/, 'une démonstration demandée dans l\'adresse est reconnue avant l\'affichage');
  assert.match(script, /!document\.querySelector\('meta\[name="jh-api"\]'\)/, 'jamais sur le site connecté : là, l\'entrée reste la connexion');
});

test('les vignettes de la photothèque annoncent leurs dimensions', () => {
  assert.match(ESPACE, /width="640" height="480"/);
});

test('l\'audit garde son outil d\'accessibilité embarqué, et joue ses parcours en parallèle', () => {
  assert.ok(existsSync(new URL('../axe.min.js', import.meta.url)), 'axe-core est dans le dépôt, sans réseau');
  const P = lire('_audit/parcours.mjs');
  assert.match(P, /JH_PARCOURS_PARALLELES/);
  assert.match(lire('_audit/parcours-espace.mjs'), /seul = null/);
});

test('un texte masqué ne peut pas élargir la page : le bouton qui le porte est son repère', () => {
  /* Constat de l'audit du 3 décembre 2026 : dans la rangée de filtres du plan de salle, qui défile au téléphone, le
     texte masqué sortait de la rangée et élargissait la page Réserver de 343 px. */
  assert.match(CSS, /\.pds__filtre, \.dej-cat__bouton, \.resa__jour, \.avent__cellule \{ position: relative; \}/);
});

test('v7.18.0 · le bouton des démonstrations (espace hors démonstration) : son nom contient ses deux textes, long et court', () => {
  assert.match(balise(ESPACE, 'data-demo-lancer '), /aria-label="Démonstrations : lancer une démonstration"/);
});
