/* v7.22.0 · Plus léger (étape « Solide », première partie). Un allègement sans changer la mise en ligne : les pages
   publiques chargent une feuille de style sans les règles de l'espace. Ces contrôles lisent les fichiers ; que les
   règles retirées ne s'appliquaient à rien est vérifié à l'écran (voir `livraison-v7.22.0.md`). Un second allègement
   (l'espace sans les bibliothèques d'animation) a été essayé puis abandonné : le dernier test dit pourquoi. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { partPublique, espaceSeul } from '../../outils/scinder-css.mjs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const SOURCE = lire('assets/css/site.css'), PUBLIQUE = lire('assets/css/site-public.css');
const PAGES = readdirSync(new URL('../../', import.meta.url)).filter((f) => f.endsWith('.html'));

test('la règle de découpage : une règle ne part que si chacun de ses sélecteurs vise l\'espace', () => {
  for (const s of ['.esp-a', '.esp-a .b', '.esp-a:not(.x) b', 'html[data-page="espace"] body', '.espace.est-connecte .esp-tete', '[data-esp-vue] i', '.esp-a:is(.b, .c)']) assert.equal(espaceSeul(`${s} `), true, s);
  /* Restent publiques : une liste mixte, une négation, une liste :is(), la classe « espace » seule (le pied de page du
     site la porte), l'attribut data-espace (le plan de salle du site s'en sert). */
  for (const s of ['.esp-a, .b', '.bouton:not(.esp-bouton)', ':is(.esp-a, .carte) p', '.espace', '.pied2__marque .espace', '[data-espace] .table', '.apercu-espace']) assert.equal(espaceSeul(`${s} `), false, s);
});

test('la feuille publique est tirée de site.css, à jour, bien formée, et vraiment plus légère', () => {
  const compte = { gardees: 0, retirees: 0, selecteurs: [] };
  assert.equal(partPublique(SOURCE, compte), PUBLIQUE, 'site-public.css n\'est pas à jour : relancer node outils/generer.mjs');
  assert.equal(partPublique(PUBLIQUE), PUBLIQUE, 'plus aucune règle propre à l\'espace n\'y reste');
  assert.equal((PUBLIQUE.match(/{/g) || []).length, (PUBLIQUE.match(/}/g) || []).length);
  assert.ok(compte.retirees > 1500 && compte.gardees > 3000, `${compte.gardees} gardées, ${compte.retirees} retirées`);
  assert.ok(PUBLIQUE.length < SOURCE.length * 0.75, 'au moins un quart de moins');
  /* Les règles gardées le sont dans le même ordre : la feuille publique est une sous-suite de la source. */
  let i = 0; for (const ligne of PUBLIQUE.split('\n').filter((l) => l.trim() && !l.trim().startsWith('@media') && l.trim() !== '}').slice(0, 4000)) { const j = SOURCE.indexOf(ligne, i); assert.ok(j >= 0, `ligne déplacée ou absente : ${ligne.slice(0, 80)}`); i = j; }
  /* Ce que les pages publiques utilisent de « l'espace » y est encore. */
  assert.match(PUBLIQUE, /\.apercu-espace/); assert.match(PUBLIQUE, /\.pied2__marque/);
});

test('chaque page publique charge la feuille publique ; l\'espace garde la feuille entière', () => {
  assert.ok(PAGES.length >= 12);
  for (const f of PAGES) { const h = lire(f), pub = /href="\/assets\/css\/site-public\.css\?v=\d+"/.test(h), entiere = /href="\/assets\/css\/site\.css\?v=\d+"/.test(h);
    if (f === 'espace.html') { assert.ok(entiere && !pub, 'espace.html charge site.css entier'); } else { assert.ok(pub && !entiere, `${f} charge site-public.css seul`); }
    /* Aucune page publique ne porte un élément que seules les règles retirées stylaient. */
    if (f !== 'espace.html') assert.doesNotMatch(h, /class="[^"]*\besp-|data-esp-|data-page="espace"/, f); }
  /* Les scripts des pages publiques non plus. */
  for (const f of ['site.js', 'venue.js', 'reception-client.js', 'commerce.js', 'disponibilites.js', 'espace-apercu.js', 'espace-stock.js']) assert.doesNotMatch(lire(`assets/js/${f}`), /["'` ]esp-[a-z]|data-esp-/, f);
});

test('l\'espace garde les bibliothèques d\'animation : son ouverture en dépend (essai du 4 décembre 2026, abandonné)', () => {
  /* Les retirer de la page de l'espace économisait 47 Ko et un quart du temps de script, mais l'animation d'ouverture de
     la page ne se lançait plus et cinq parcours d'audit s'interrompaient à l'entrée. Elles restent donc sur toutes les pages. */
  for (const f of PAGES) { const n = (lire(f).match(/\/assets\/vendor\/(gsap|ScrollTrigger|SplitText)\.min\.js/g) || []).length; assert.equal(n, 3, f); }
});
