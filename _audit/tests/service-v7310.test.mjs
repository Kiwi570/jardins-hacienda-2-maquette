/* v7.31.0 · L'écran Service : la liste d'abord (premier écran de « l'essentiel d'une démo », choix de Paul du 8 décembre
   2026). Ces contrôles lisent les fichiers ; la mise en page est vérifiée à l'écran (`livraison-v7.31.0.md`) et par
   l'audit (parcours « prête à présenter »). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), VUE = lire('assets/js/espace-vue-service.js'), AUDIT = lire('_audit/parcours-espace.mjs');
const BLOC = CSS.slice(CSS.indexOf('v7.31.0 · L\'écran Service : la liste d\'abord'), CSS.indexOf('v7.32.0 · '));
const P = '.esp-panneau[data-service]';
const ech = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const blocMedia = (debut) => { const i = BLOC.indexOf(debut); assert.ok(i >= 0, debut); return BLOC.slice(i, BLOC.indexOf('\n}\n', i)); };

test('à l\'ordinateur : la liste à gauche, le graphique, les tables et les rappels à droite', () => {
  const large = blocMedia('@media screen and (min-width: 1280px) {');
  assert.match(large, new RegExp(`${ech(P)} \\{ display: grid; grid-template-columns: minmax\\(0, 1fr\\) clamp\\(280px, 22vw, 320px\\); grid-auto-flow: row dense; align-items: start; column-gap: 16px; \\}`));
  /* Tout bloc inconnu (clients qui se présentent, liste d'attente, service vide) garde toute la largeur. */
  assert.match(large, new RegExp(`${ech(P)} > \\* \\{ grid-column: 1 / -1; min-width: 0; \\}`));
  assert.match(large, new RegExp(`${ech(P)} > \\.esp-frise \\{ grid-column: 1; grid-row: span 3; \\}`));
  assert.match(large, new RegExp(`${ech(P)} > :is\\(\\.esp-charge, \\.esp-tables-etat, \\.esp-rappels\\) \\{ grid-column: 2; \\}`));
});

test('à la tablette : la liste d\'abord, le graphique et les tables dessous, dans l\'ordre du téléphone', () => {
  const tab = blocMedia('@media screen and (min-width: 721px) and (max-width: 1279px) {');
  assert.match(tab, new RegExp(`${ech(P)} \\{ display: flex; flex-direction: column; \\}`));
  assert.match(tab, new RegExp(`${ech(P)} > \\.esp-charge \\{ order: 2; margin-top: 16px; \\}`));
  assert.match(tab, new RegExp(`${ech(P)} > :is\\(\\.esp-tables-etat, \\.esp-portee\\) \\{ order: 3; \\}`));
  /* La règle du téléphone (v7.11) n'est pas touchée. */
  assert.match(CSS, /@media \(max-width: 720px\) \{ \[data-service\] \{ display: flex; flex-direction: column; \} \[data-service\] > \.esp-charge \{ order: 2; margin-top: 16px; \}/);
});

test('la ligne à l\'ordinateur : qui et quoi, les boutons sur une ligne, la frise en trait fin', () => {
  const large = blocMedia('@media screen and (min-width: 1280px) {');
  assert.match(large, new RegExp(`${ech(P)} \\.esp-frise__ligne \\{ grid-template-columns: minmax\\(0, 1fr\\) auto; grid-template-areas: "qui actions" "piste piste"; gap: 8px 14px; padding: 10px 14px; \\}`));
  assert.match(large, new RegExp(`${ech(P)} \\.esp-frise__piste \\{ grid-area: piste; height: 8px; \\}`));
  assert.match(large, new RegExp(`${ech(P)} \\.esp-frise__axe \\{ grid-template-columns: 0 minmax\\(0, 1fr\\) 0; gap: 0; \\}`));
  /* Les formulaires d'une ligne (modifier, retard, groupe incomplet, changement demandé) prennent toute sa largeur. */
  assert.match(large, new RegExp(`${ech(P)} \\.esp-frise__ligne > :is\\(\\.esp-frise__form, \\.esp-frise__outil, \\.esp-frise__modif\\) \\{ grid-column: 1 / -1; \\}`));
});

test('« Autres actions » : le mot entier reste dans la page, seule sa fin est masquée à l\'ordinateur', () => {
  assert.match(VUE, /<summary class="esp-bouton esp-bouton--discret"><span>Autres<span class="esp-frise__plus-suite"> actions<\/span><\/span><\/summary>/);
  assert.match(blocMedia('@media screen and (min-width: 1280px) {'), new RegExp(`${ech(P)} \\.esp-frise__plus-suite \\{ position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset\\(50%\\); white-space: nowrap; \\}`));
  assert.doesNotMatch(BLOC, /esp-frise__plus-suite \{[^}]*display: none/);
});

test('les lignes prennent l\'ombre de l\'habillage sans perdre leurs repères d\'état', () => {
  const ecran = blocMedia('@media screen {');
  assert.match(ecran, /\.esp-vue\[data-vue="resas"\] \.esp-frise__ligne \{ border-color: transparent; box-shadow: var\(--e-ombre-carte\); \}/);
  assert.match(ecran, /\.esp-frise__ligne:is\(\.est-p-retard, \.est-p-non-traitee\) \{ box-shadow: inset 4px 0 0 var\(--rouge\), var\(--e-ombre-carte\); \}/);
  assert.match(ecran, /\.esp-frise__ligne:is\(\.est-p-arrive, \.est-a-confirmer\) \{ box-shadow: inset 4px 0 0 var\(--or\), var\(--e-ombre-carte\); \}/);
  assert.match(ecran, /\.esp-frise__ligne\.est-ouverte \{ box-shadow: inset 0 0 0 2px var\(--or\), var\(--e-ombre-carte\); \}/);
  assert.match(ecran, /\.esp-frise__ligne:is\(\.est-refusee, \.est-annulee, \.est-absente, \.est-p-parti\) \{ border: 1px dashed var\(--couleur-ligne\); box-shadow: none; \}/);
});

test('rien ne change à l\'impression ni dans l\'ordre du code : toutes les règles sont « à l\'écran »', () => {
  /* Chaque règle du bloc est dans un @media screen : la feuille de service imprimée garde sa mise en page. */
  const sans = BLOC.replace(/@media screen[^{]*\{[\s\S]*?\n\}\n/g, '');
  assert.doesNotMatch(sans, /\{[^}]*:/);
  /* L'ordre des blocs dans le code est celui d'avant : l'en-tête, le graphique, la liste, les tables, les rappels. */
  const i = (s) => VUE.indexOf(s); assert.ok(i('class="esp-carte esp-charge"') < i('<div class="esp-frise"') && i('<div class="esp-frise"') < i('typo(zoneTables(acc) + zoneRappels(acc))'));
});

test('l\'audit contrôle la disposition et les lignes, puis rend l\'onglet de départ', () => {
  assert.ok(AUDIT.includes('faux(\'Agenda, Service : la liste d\\\'abord, le graphique à côté ou dessous\', taille.w >= 1280 ? s.gaucheGraphe >= s.droiteListe && Math.abs(s.hautGraphe - s.hautListe) < 40 : s.hautGraphe > s.hautListe,'));
  assert.ok(AUDIT.includes('faux(\'Agenda, Service : des lignes aux cibles de 44 px, « Autres actions » entier\', s.lignes > 0 && s.petits === 0'));
});

test('le site public ne reçoit rien', () => {
  assert.doesNotMatch(lire('assets/css/site-public.css'), /esp-frise__plus-suite|esp-panneau\[data-service\] \{ display: grid/);
});
