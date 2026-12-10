/* v7.30.0 · Les restes de l'habillage (demande de Paul du 7 décembre 2026, 21 h 11 : finir l'habillage sans l'attendre).
   Trois écrans gardaient leur en-tête d'avant. Ces contrôles lisent les fichiers ; la mise en page est vérifiée à
   l'écran (`livraison-v7.30.0.md`) et par l'audit (parcours « prête à présenter »). */
/* v7.36.0 (« Clair et net ») : les bandes ne sont plus sombres ; l'audit contrôle désormais un titre à l'encre sur carte blanche.
   Les lignes de ce fichier qui citent ces contrôles de couleur suivent l'audit ; rien d'autre n'y change. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), AUDIT = lire('_audit/parcours-espace.mjs');
const DEBUT = CSS.indexOf('v7.30.0 · Les restes de l\'habillage'), FIN = CSS.indexOf('v7.31.0 · L\'écran Service : la liste d\'abord');
const BLOC = CSS.slice(DEBUT, FIN > DEBUT ? FIN : undefined);
const SEC = '.esp-vue[data-vue="demandes"] :is([data-com-preparation], [data-com-cartes]) > .esp-rec-tete', BIL = '.esp-vue[data-vue="resas"] .esp-semaine--bilan';
const ech = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const blocMedia = (debut) => { const i = BLOC.indexOf(debut); assert.ok(i >= 0, debut); return BLOC.slice(i, BLOC.indexOf('\n}\n', i)); };

test('Demandes : les deux écrans secondaires ont la bande de la rubrique, à partir de 761 px', () => {
  const large = blocMedia('@media (min-width: 761px) {');
  assert.match(large, new RegExp(`${ech(SEC)} \\{ padding: 12px clamp\\(18px, 2\\.6vw, 36px\\); border-radius: var\\(--e-r-grand\\); color: var\\(--e-surface\\); background: linear-gradient\\([^;]*lanternes-1280\\.webp`));
  assert.match(large, new RegExp(`${ech(SEC)} \\.esp-rec-tete__titre \\{ color: inherit; font-size: clamp\\(27px, 2\\.2vw, 32px\\);`));
  assert.match(large, new RegExp(`${ech(SEC)} \\.esp-rec-tete__sous \\{ color: rgba\\(255, 253, 248, \\.86\\); \\}`));
});

test('Agenda, Bilan : la semaine a la bande de la rubrique, à partir de 761 px', () => {
  const large = blocMedia('@media (min-width: 761px) {');
  assert.match(large, new RegExp(`${ech(BIL)} \\{ margin-bottom: 14px; padding: 12px clamp\\(18px, 2\\.6vw, 36px\\); border-radius: var\\(--e-r-grand\\); color: var\\(--e-surface\\); background: linear-gradient\\([^;]*salle-nuit-1280\\.webp`));
  assert.match(large, new RegExp(`${ech(BIL)} \\.esp-rond \\{ border-color: rgba\\(255, 253, 248, \\.34\\); background: rgba\\(28, 23, 18, \\.58\\); color: var\\(--e-surface\\); \\}`));
  assert.match(large, new RegExp(`${ech(BIL)} \\.esp-rond:focus-visible \\{ outline: 3px solid #f3c97a; outline-offset: 2px; \\}`));
});

test('rien n\'est réécrit : la feuille de style seule, limitée à ces trois écrans', () => {
  /* Toute règle du bloc sur un en-tête est limitée à sa rubrique et à ses écrans. */
  for (const m of BLOC.matchAll(/^\s*([^{}@\/\n][^{}\n]*)\{/gm)) for (const sel of m[1].split(/,(?![^(]*\))/)) {
    if (/esp-rec-tete/.test(sel)) assert.ok(sel.trim().startsWith(SEC), sel);
    if (/esp-semaine/.test(sel)) assert.ok(sel.trim().startsWith(BIL), sel);
  }
  /* Hors du bloc « à partir de 761 px », seules les cartes et l'impression sont touchées : le téléphone garde ses en-têtes. */
  const hors = BLOC.replace(blocMedia('@media (min-width: 761px) {'), '').replace(blocMedia('@media print {'), '');
  assert.doesNotMatch(hors, /esp-rec-tete|esp-semaine--bilan/);
});

test('les cartes de ces écrans prennent l\'ombre de l\'habillage', () => {
  assert.match(BLOC, /\.esp-vue\[data-vue="demandes"\] \.esp-com \.esp-carte, \.esp-vue\[data-vue="resas"\] \.esp-tuile \{ border-color: transparent; box-shadow: var\(--e-ombre-carte\); \}/);
});

test('l\'audit contrôle les trois en-têtes, à l\'ordinateur comme au téléphone, et rend l\'écran de départ', () => {
  for (const t of ['Demandes, Préparation et retraits : l\\\'en-tête en bande à partir de 761 px', 'Demandes, Cartes cadeaux émises : l\\\'en-tête en bande à partir de 761 px', 'Agenda, Bilan : la semaine en bande à partir de 761 px']) assert.ok(AUDIT.includes(`faux('${t}', bande(x) && `), t);
  assert.match(AUDIT, /const bande = \(x\) => x\.tete && x\.titre && x\.petits === 0 && \(taille\.w >= 761 \? x\.texte > 200 && x\.rayon >= 20 : x\.texte < 80 && x\.rayon === 0\);/);
  assert.match(AUDIT, /await page\.locator\('\[data-com-acces\] \[data-com-retour="liste"\]'\)\.click\(\);/);
});

test('le site public ne reçoit rien', () => {
  assert.doesNotMatch(lire('assets/css/site-public.css'), /esp-semaine--bilan \{ margin-bottom: 14px; padding: 12px|data-com-preparation\], \[data-com-cartes\]\) > \.esp-rec-tete \{ padding: 12px/);
});
