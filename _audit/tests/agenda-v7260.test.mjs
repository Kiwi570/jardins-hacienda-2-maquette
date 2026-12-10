/* v7.26.0 · La rubrique Agenda dans le nouvel habillage (deuxième des cinq rubriques, « ok go » de Paul le 7 décembre 2026).
   Ces contrôles lisent les fichiers ; la mise en page est vérifiée à l'écran (`livraison-v7.26.0.md`) et par l'audit
   (parcours « prête à présenter » : la bande d'Agenda, l'en-tête de Service). */
/* v7.36.0 (« Clair et net ») : les bandes ne sont plus sombres ; l'audit contrôle désormais un titre à l'encre sur carte blanche.
   Les lignes de ce fichier qui citent ces contrôles de couleur suivent l'audit ; rien d'autre n'y change. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), ESPACE = lire('assets/js/espace.js'), AUDIT = lire('_audit/parcours-espace.mjs');
const DEBUT = CSS.indexOf('v7.26.0 · La rubrique Agenda dans le nouvel habillage'), FIN = CSS.indexOf('v7.27.0 · La rubrique Offres dans le nouvel habillage');
const BLOC = CSS.slice(DEBUT, FIN > DEBUT ? FIN : undefined);
const TETE = '.esp-vue[data-vue="resas"] .esp-service-tete', ETAT = '.esp-scene[data-scenario]:not(.est-compacte):not([hidden]) ~ .esp-app';
const blocMedia = (debut) => { const i = BLOC.indexOf(debut); assert.ok(i >= 0, debut); return BLOC.slice(i, BLOC.indexOf('\n}\n', i)); };

test('Agenda : la bande réunit la semaine et le jour choisi, sans rien réécrire', () => {
  /* Un seul ajout dans la page : l'ouverture et la fermeture de la bande, autour des deux blocs d'avant. */
  assert.match(ESPACE, /<header class="esp-bande esp-bande--agenda" data-bande="agenda">\s*<div class="esp-semaine">/);
  assert.match(ESPACE, /<span>Ajouter une réservation<\/span><\/button><\/div>\s*<\/header>/);
  assert.equal(ESPACE.split('esp-bande--agenda').length - 1, 1);
  /* Les jours, la navigation de semaine et le bouton d'ajout gardent leurs repères. */
  assert.match(ESPACE, /<button type="button" class="esp-jour\$\{iso === A\.iso \? ' est-auj' : ''\}/); assert.match(ESPACE, /data-jour="\$\{iso\}" aria-pressed="\$\{iso === etat\.jour\}"/);
  assert.match(ESPACE, /data-semaine="-7" aria-label="Semaine précédente"/); assert.match(ESPACE, /class="bouton esp-ajouter" data-ajouter aria-expanded="\$\{etat\.ajoutOuvert\}"/);
});

test('un jour par tuile : sombre sur la photo, clair quand il est choisi, aujourd\'hui avec son liseré', () => {
  assert.match(BLOC, /\.esp-bande--agenda \{[^}]*url\(\/assets\/images\/vraie\/salle-nuit-1280\.webp\)/);
  assert.ok(readFileSync(new URL('../../assets/images/vraie/salle-nuit-1280.webp', import.meta.url)).length > 10000);
  assert.match(BLOC, /\.esp-bande--agenda \.esp-jour \{ border-color: rgba\(255, 253, 248, \.22\); background: rgba\(28, 23, 18, \.62\); color: var\(--e-surface\); \}/);
  assert.match(BLOC, /\.esp-bande--agenda \.esp-jour\[aria-pressed="true"\] \{ border-color: var\(--e-surface\); background: var\(--e-surface\); color: var\(--couleur-texte\); \}/);
  assert.match(BLOC, /\.esp-bande--agenda \.esp-jour\.est-auj \{ box-shadow: inset 0 0 0 2px #f3c97a; \}/);
  assert.match(BLOC, /\.esp-bande--agenda \.esp-rond \{[^}]*background: rgba\(28, 23, 18, \.58\);/);
  assert.match(BLOC, /\.esp-bande--agenda :is\(button, a\):focus-visible \{ outline: 3px solid #f3c97a;/);
  /* Au téléphone, les sept jours gardent leur largeur de cible. */
  assert.match(blocMedia('@media (max-width: 760px) {'), /\.esp-bande--agenda \{ gap: 8px; margin-bottom: 12px; padding: 12px 8px; \}[\s\S]*\.esp-bande--agenda \.esp-semaine__jours \{ gap: 4px; \}/);
});

test('Service, Salle, Attente : leur en-tête commun devient la bande, à partir de 761 px et dans la rubrique seulement', () => {
  const large = blocMedia('@media (min-width: 761px) {');
  assert.match(large, new RegExp(`${TETE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{ align-items: center;[^}]*border-radius: var\\(--e-r-grand\\); color: var\\(--e-surface\\); background: linear-gradient\\([^;]*salle-nuit-1280\\.webp`));
  /* Hors de ce bloc, l'en-tête n'est touché que pour les consignes développées (1000 px et plus) et pour l'impression. */
  const hors = BLOC.replace(large, '');
  for (const m of hors.matchAll(/^\s*([^{}@\/\n][^{}\n]*esp-service-tete[^{}\n]*)\{/gm)) assert.ok(m[1].trim().startsWith(ETAT) || /^\.esp-bande--agenda, /.test(m[1].trim()) || m[1].trim().startsWith(`${TETE}__resume`), m[1]);
  /* Toute règle sur l'en-tête est limitée à la rubrique Agenda : ailleurs il ne change pas. */
  for (const m of BLOC.matchAll(/^\s*([^{}@\/\n][^{}\n]*esp-service-tete[^{}\n]*)\{/gm)) for (const sel of m[1].split(/,(?![^(]*\))/)) if (/esp-service-tete/.test(sel)) assert.match(sel, /\.esp-vue\[data-vue="resas"\] \.esp-service-tete/, sel);
  /* Ce qui a son propre fond clair garde un texte sombre ; le bouton principal reste rouge. */
  assert.match(large, new RegExp(`${TETE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\.esp-rec-notice \\{ color: var\\(--couleur-texte\\); \\}`));
  assert.match(large, new RegExp(`${TETE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\.esp-bouton:not\\(\\.esp-bouton--ok\\) \\{[^}]*background: rgba\\(28, 23, 18, \\.58\\);`));
  assert.match(large, new RegExp(`${TETE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\.esp-choix__b\\[aria-pressed="true"\\] \\{ background: var\\(--e-surface\\); color: var\\(--couleur-texte\\); \\}`));
});

test('les cartes de la rubrique prennent l\'ombre de l\'habillage', () => {
  assert.match(BLOC, /\.esp-vue\[data-vue="resas"\] \.esp-service, \.esp-vue\[data-vue="resas"\] \.esp-carte \{ border-color: transparent; box-shadow: var\(--e-ombre-carte\); \}/);
});

test('consignes développées : les bandes de l\'agenda se resserrent, à l\'ordinateur seulement', () => {
  const b = blocMedia('@media screen and (min-width: 1000px) {'); const regles = [...b.matchAll(/^\s*([^{}@\/\n][^{}\n]*)\{/gm)].map((m) => m[1].trim());
  assert.equal(regles.length, 2); for (const r of regles) assert.ok(r.startsWith(ETAT), r);
});

test('l\'audit contrôle la bande d\'Agenda et l\'en-tête de Service, et rend l\'onglet de départ', () => {
  assert.match(AUDIT, /faux\('Agenda : la bande, la semaine en tuiles et le bouton d\\'ajout', ag\.bande && ag\.jours === 7 && ag\.petits === 0 && ag\.choisis === 1 && ag\.pleinChoisi && ag\.encreAutres && ag\.titre && ag\.ajout > 0 && ag\.ajout <= ag\.nav/);
  assert.match(AUDIT, /faux\('Agenda, Service : l\\'en-tête en bande à partir de 761 px, tel quel au téléphone', sv\.tete && \(taille\.w >= 761 \? sv\.texte > 200 && sv\.rayon >= 20 && sv\.choix > 0 && sv\.choix <= sv\.ecran : sv\.texte < 80 && sv\.rayon === 0\)/);
  assert.match(AUDIT, /await og\(depart\); await aller\(page, 'demandes'\); \}/);
});

test('le site public ne reçoit rien de la rubrique', () => {
  assert.doesNotMatch(lire('assets/css/site-public.css'), /esp-bande--agenda|salle-nuit-1280\.webp\) center 55%/);
});
