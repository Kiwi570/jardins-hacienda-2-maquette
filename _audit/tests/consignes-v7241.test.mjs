/* v7.24.1 · Consignes de la démonstration développées, à l'ordinateur : le bandeau d'Aujourd'hui devient une bande, pour que la
   première priorité et son action restent dans le premier écran (recul de la v7.24.0, vu en ligne chez Paul le 5 décembre 2026 :
   les mesures de la v7.24.0 réduisaient les consignes). La mise en page elle-même est contrôlée par l'audit (parcours
   « prête à présenter », à 1366 × 768) ; ici, les règles et leurs garde-fous. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), ESPACE = lire('assets/js/espace.js'), AUDIT = lire('_audit/parcours-espace.mjs');
const BLOC = CSS.slice(CSS.indexOf('/* v7.24.1 · Consignes de la démonstration développées'), CSS.indexOf('/* Sous 1280 px (barre latérale comprise), le bandeau se resserre'));
const ETAT = '.esp-scene[data-scenario]:not(.est-compacte):not([hidden]) ~ .esp-app';
const ech = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test('la bande ne s\'applique qu\'aux consignes développées d\'une démonstration, à l\'ordinateur', () => {
  assert.ok(BLOC.length > 500);
  /* L'état vient de l'outil lui-même : la zone de démonstration porte `data-scenario`, et `est-compacte` quand elle est réduite. */
  assert.match(ESPACE, /zoneScene\.dataset\.scenario = SC\.id;/); assert.match(ESPACE, /zoneScene\.classList\.toggle\('est-compacte', compact\);/);
  /* Chaque règle du bloc exige cet état, dans une requête « écran, 1000 px et plus » : hors démonstration, consignes réduites, téléphone, rien ne change. */
  const regles = [...BLOC.matchAll(/^\s*([^{}@\/\n][^{}\n]*)\{/gm)].map((m) => m[1].trim());
  assert.ok(regles.length >= 12, String(regles.length));
  for (const r of regles) assert.ok(r.startsWith(ETAT), r);
  assert.deepEqual([...BLOC.matchAll(/^@media ([^{]+)\{/gm)].map((m) => m[1].trim()), ['screen and (min-width: 1000px)', 'screen and (min-width: 1280px)']);
});

test('dans la bande : les chiffres en une phrase, « Voir comme » replié avec le rôle écrit, rien de retiré sans doublon', () => {
  assert.match(BLOC, new RegExp(`${ech(ETAT)} \\.esp-hero__chiffres \\{ display: none; \\}\\s*${ech(ETAT)} \\.esp-hero__resume \\{ display: block;`));
  assert.match(BLOC, new RegExp(`${ech(ETAT)} \\.esp-hero \\.esp-metier--ordi \\{ display: none; \\}\\s*${ech(ETAT)} \\.esp-hero \\.esp-metier-tel \\{ display: block; \\}`));
  /* Le panneau du menu replié, à droite de la bande, s'ouvre vers la gauche : il reste dans l'écran. */
  assert.match(BLOC, new RegExp(`${ech(ETAT)} \\.esp-hero \\.esp-metier-tel__panneau \\{ right: 0; left: auto; \\}`));
  /* La phrase d'ouverture laisse la place : le titre « Les priorités » et le temps fort, qui suivent, disent la même chose. */
  assert.match(BLOC, new RegExp(`${ech(ETAT)} \\.esp-hero__phrase \\{ display: none; \\}`));
  /* L'action d'une priorité suit son texte. */
  assert.match(BLOC, new RegExp(`${ech(ETAT)} \\.esp-acc__priorites \\.esp-conseil__actions \\{ margin-top: 0; \\}`));
  /* Aucune taille de texte réduite sous celles du système. */
  assert.doesNotMatch(BLOC, /font-size: (?:1[0-9]|2[0-6])px/);
});

test('l\'audit mesure les deux états à l\'ordinateur : consignes développées, puis réduites', () => {
  assert.match(AUDIT, /faux\('bandeau développé : la première priorité à l\\'écran', d\.bouton > 0 && d\.bouton <= d\.ecran && d\.hero > 0 && d\.hero <= 200 && d\.tuiles === 0 && d\.resume && d\.role === 'Direction'/);
  assert.match(AUDIT, /faux\('bandeau réduit : Aujourd\\'hui reprend ses tuiles', d\.tuiles === 3 && !d\.resume && d\.bouton > 0 && d\.bouton <= d\.ecran/);
  /* Le contrôle « développé » passe avant qu'on réduise les consignes. */
  assert.ok(AUDIT.indexOf("faux('bandeau développé : la première priorité à l\\'écran'") < AUDIT.indexOf("faux('bandeau : compact au clavier'"));
});
