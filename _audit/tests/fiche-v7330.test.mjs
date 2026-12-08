/* v7.33.0 · La fiche client : ce que l'agenda sait à gauche, ce que la maison note à droite (troisième écran de
   « l'essentiel d'une démo », choix de Paul du 8 décembre 2026). Ces contrôles lisent les fichiers ; la mise en page
   est vérifiée à l'écran (`livraison-v7.33.0.md`) et par l'audit (parcours « prête à présenter »). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), VUE = lire('assets/js/espace-vue-client.js'), AUDIT = lire('_audit/parcours-espace.mjs');
const BLOC = CSS.slice(CSS.indexOf('v7.33.0 · La fiche client : ce que l\'agenda sait à gauche, ce que la maison note à droite'), CSS.indexOf('v7.34.0 · '));
const large = () => { const i = BLOC.indexOf('@media screen and (min-width: 1100px) {'); assert.ok(i >= 0); return BLOC.slice(i, BLOC.indexOf('\n}\n', i)); };

test('à l\'ordinateur : la fenêtre s\'élargit, l\'historique à gauche, les notes de la maison à droite', () => {
  const l = large();
  assert.match(l, /\.esp-modale--fiche \.esp-modale__boite \{ width: min\(100%, 1120px\); \}/);
  assert.match(l, /\.esp-fiche \{ grid-template-columns: minmax\(0, 1fr\) clamp\(380px, 40%, 440px\); grid-template-rows: repeat\(30, auto\) 1fr; gap: 0 28px; \}/);
  assert.match(l, /\.esp-fiche > \* \{ grid-column: 1; margin-bottom: 14px; \}/);
  assert.match(l, /\.esp-fiche > \.esp-fiche__form \{ grid-column: 2; grid-row: 1 \/ -1; align-self: start; margin-bottom: 0; padding: 16px 18px; border-radius: var\(--e-r-carte\); background: var\(--e-surface\); box-shadow: var\(--e-ombre-carte\); \}/);
});

test('sous 1100 px, rien ne change de place : la fenêtre de 640 px et son ordre restent ceux d\'avant', () => {
  assert.match(CSS, /\.esp-modale--fiche \.esp-modale__boite \{ width: min\(100%, 640px\); \}/);
  assert.match(CSS, /\.esp-fiche \{ display: grid; align-content: start; gap: 14px; min-height: 0; padding-right: 4px; overflow: auto; overscroll-behavior: contain; \}/);
  /* Hors de la règle « ordinateur », le bloc ne contient que la ligne des allergies. */
  const hors = BLOC.replace(/@media screen[^{]*\{[\s\S]*?\n\}\n/g, '');
  assert.deepEqual([...hors.matchAll(/\n(\.[^{\n]+) \{/g)].map((m) => m[1]), ['.esp-fiche__allergies', '.esp-fiche__allergies[hidden]']);
});

test('l\'ordre du code ne change pas : ce que l\'agenda sait, les notes, puis les demandes et les réservations', () => {
  const i = (s) => { const n = VUE.indexOf(s); assert.ok(n >= 0, s); return n; };
  assert.ok(i('<p class="esp-fiche__contact">') < i('<form class="esp-fiche__form" data-form-client>') && i('<form class="esp-fiche__form" data-form-client>') < i('<h3>Ses demandes</h3>') && i('<h3>Ses demandes</h3>') < i('<h3>Dans l\'agenda</h3>'));
});

test('les allergies notées se lisent en tête de fiche, dans les mots des réservations', () => {
  assert.match(VUE, /<div class="esp-fiche">\n {8}<p class="esp-fiche__allergies" data-client-allergies\$\{f\.allergies\.length \? '' : ' hidden'\}><b>Allergies\\u00a0:<\/b> <span data-client-allergies-liste>\$\{e\(f\.allergies\.join\(', '\)\.toLowerCase\(\)\)\}<\/span><\/p>/);
  /* Même forme que sur une réservation : « Allergies : gluten, lait ». */
  assert.match(VUE, /`Allergies\\u00a0: \$\{a\.join\(', '\)\.toLowerCase\(\)\}`/);
  assert.match(BLOC, /\n\.esp-fiche__allergies \{ padding: 10px 14px; border-radius: var\(--e-r-carte\); background: #f6dcd9; color: #8a1f1a; font-size: var\(--e-t-corps\); font-weight: 700; \}/);
  assert.match(BLOC, /\n\.esp-fiche__allergies\[hidden\] \{ display: none; \}/);
});

test('la ligne suit ce qui est enregistré : mise à jour après l\'enregistrement, jamais avant', () => {
  const i = VUE.indexOf('function noter() {'), j = VUE.indexOf('/** Ouvre la fiche du client'); assert.ok(i > 0 && j > i);
  const noter = VUE.slice(i, j), apres = noter.indexOf('const apres = notesDe(S(), cle);'), maj = noter.indexOf('$(\'[data-client-allergies]\', fen).hidden = !apres.allergies.length;');
  assert.ok(apres > 0 && maj > apres);
  assert.match(noter, /\$\('\[data-client-allergies-liste\]', fen\)\.textContent = apres\.allergies\.join\(', '\)\.toLowerCase\(\);/);
  /* Les règles d'enregistrement ne sont pas touchées : seul ce qui a changé est écrit. */
  assert.match(noter, /const courant = notesDe\(S\(\), cle\), \{ champs, conflits \} = changementsFiche\(ouverture, saisie, courant\)/);
  assert.match(noter, /if \(!champs && !conflits\.length\) return;/);
});

test('l\'audit contrôle la disposition et la ligne des allergies, sans rien cocher', () => {
  assert.ok(AUDIT.includes('faux(\'Clients, fiche : ce que l\\\'agenda sait à gauche, ce que la maison note à droite\', (taille.w >= 1100 ? fc.form.g >= fc.chiffres.d && fc.agenda.h < fc.zone.b && fc.agenda.g < fc.form.g : fc.form.h >= fc.chiffres.b && fc.agenda.h >= fc.form.b) && fc.petits === 0 && fc.deborde <= 1,'));
  assert.ok(AUDIT.includes('faux(\'Clients, fiche : la ligne « Allergies » dit les cases cochées, et rien d\\\'autre\','));
  const i = AUDIT.indexOf('/* v7.33.0 : la fiche client.'), bloc = AUDIT.slice(i, AUDIT.indexOf('await aller(page, \'demandes\'); }', i));
  assert.doesNotMatch(bloc, /\.check\(|\.fill\(|\.type\(/);
  assert.match(bloc, /await page\.keyboard\.press\('Escape'\)/);
});

test('le site public ne reçoit rien', () => {
  assert.doesNotMatch(lire('assets/css/site-public.css'), /esp-fiche__allergies|esp-modale--fiche \.esp-modale__boite \{ width: min\(100%, 1120px\)/);
});
