/* v7.35.0 · L'accueil du site public : plus de temps d'arrêt à chaque changement de section (dernier point de
   « l'essentiel d'une démo », choix de Paul du 8 décembre 2026). Ces contrôles lisent les fichiers ; les mesures de
   fluidité et les couleurs de l'en-tête, avant et après, sont dans `livraison-v7.35.0.md`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const SITE = lire('assets/js/site.js'), CSS = lire('assets/css/site.css');

test('les deux couleurs de l\'en-tête se posent sur l\'en-tête, jamais sur la racine', () => {
  assert.match(SITE, /const teinterEntete = \(fond, texte\) => \{ const cible = document\.querySelector\('\[data-entete\]'\) \|\| html; cible\.style\.setProperty\('--entete-fond', fond\); cible\.style\.setProperty\('--entete-texte', texte\); \};/);
  /* Plus aucune écriture de ces deux propriétés sur la racine : chacune ferait recalculer le style de toute la page. */
  assert.doesNotMatch(SITE, /html\.style\.setProperty\('--entete-(fond|texte)'/);
  assert.equal((SITE.match(/teinterEntete\(/g) || []).length, 3);
});

test('les trois endroits gardent leurs couleurs : le fil de l\'accueil, La carte, Réserver', () => {
  assert.ok(SITE.includes('teinterEntete(`rgb(${TEINTES[a.l].join(\',\')})`, NUIT.has(a.l) ? \'#f6efe2\' : \'#1c1712\');'));
  assert.ok(SITE.includes('teinterEntete(mo === \'soir\' ? \'#120c09\' : \'#f6f1e7\', mo === \'soir\' ? \'#f6efe2\' : \'#1c1712\');'));
  assert.ok(SITE.includes('teinterEntete(sv === \'midi\' ? \'#f6f1e7\' : \'#120c09\', sv === \'midi\' ? \'#1c1712\' : \'#f6efe2\');'));
  /* Le thème de l'en-tête (logo de jour ou de nuit, liens) reste un attribut de la racine : il ne fait recalculer que ce qui en dépend. */
  assert.equal((SITE.match(/html\.dataset\.enteteTheme = /g) || []).length, 4);
});

test('la couleur du voile n\'est réécrite sur la racine que si elle change', () => {
  assert.ok(SITE.includes('if (html.style.getPropertyValue(\'--voile-fond\') !== \'#f6f1e7\') html.style.setProperty(\'--voile-fond\', \'#f6f1e7\');'));
});

test('la feuille de style n\'est pas touchée : seul l\'en-tête lit ces deux couleurs', () => {
  assert.match(CSS, /\[data-entete\] \{ background: var\(--entete-fond\); color: var\(--entete-texte\); \}/);
  assert.equal((CSS.match(/var\(--entete-fond\)/g) || []).length, 1);
  assert.equal((CSS.match(/var\(--entete-texte\)/g) || []).length, 1);
  assert.doesNotMatch(CSS, /v7\.35\.0/);
});
