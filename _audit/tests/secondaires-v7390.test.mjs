/* v7.39.0 · Les écrans secondaires : fiche client, dossier de réception, plan de salle, bilans. Ces contrôles lisent
   la feuille de style et le module des réceptions : le bloc n'habille que l'espace, sans `!important` ni animation
   nommée ; le dossier a reçu la tête en couleur ; la fiche du jour J tient sur deux colonnes larges ; les listes sont
   groupées sans perdre le cadre d'un choix ; le point médian ne commence plus une ligne à l'écran, et le document
   imprimé n'est pas touché. L'apparence elle-même est vérifiée à l'écran. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), PUBLIC = lire('assets/css/site-public.css'), REC = lire('assets/js/espace-vue-receptions.js');
/* v7.40.0 : le bloc s'arrête où commence celui de la version suivante, contrôlé par `defauts-v7400.test.mjs`. */
const d38 = CSS.indexOf('v7.38.0 · L\'espace réorganisé'), debut = CSS.indexOf('v7.39.0 · Les écrans secondaires'), suite = CSS.indexOf('/* =====================================================================================================================\n   v7.40.0 · '); const BLOC = CSS.slice(CSS.indexOf('*/', debut) + 2, suite), B38 = CSS.slice(CSS.indexOf('*/', d38) + 2, debut);
const P = 'html[data-page="espace"]:not(#_):not(#__)';

test('le bloc existe, après celui de la v7.38.0, et il n\'habille que l\'espace', () => {
  assert.ok(debut > d38 && d38 > 0); assert.ok(suite > debut, 'le bloc v7.40.0 suit celui-ci');
  const sans = BLOC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]+\{/g, '');
  const couper = (liste) => { const out = []; let d = 0, c = ''; for (const ch of liste) { if (ch === '(') d += 1; if (ch === ')') d -= 1; if (ch === ',' && d === 0) { out.push(c); c = ''; } else c += ch; } out.push(c); return out.map((x) => x.trim()).filter(Boolean); };
  const selecteurs = [...sans.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => couper(m[1]));
  assert.ok(selecteurs.length > 30, `${selecteurs.length} sélecteurs`);
  assert.deepEqual(selecteurs.filter((s) => !s.startsWith(P)), []);
  assert.ok(!BLOC.includes('!important')); assert.ok(!/@keyframes|@property/.test(BLOC));
  assert.ok(!PUBLIC.includes(':not(#__)'));
});

test('le dossier de réception a reçu la tête en couleur', () => {
  assert.ok(!B38.includes('.esp-rec-tete:not(.esp-rec-tete--dossier)'), 'plus d\'exception pour le dossier');
  assert.ok(B38.includes(':is(.esp-bande, .esp-service-tete, .esp-semaine--bilan, .esp-rec-tete) { --t:'));
  assert.ok(B38.includes(':is(h2, h3, h4, p, small, label, b, strong, a, summary, dt, dd, .esp-lien, span):not('), 'les faits de l\'en-tête (dt, dd) passent en blanc');
});

test('la fiche du jour J tient sur deux colonnes larges', () => {
  assert.match(BLOC, /@media \(min-width: 1200px\) \{\s*html\[data-page="espace"\]:not\(#_\):not\(#__\) \.esp-rec-fiche \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
});

test('les listes groupées gardent le cadre d\'un choix', () => {
  assert.ok(BLOC.includes(`${P} .espace .esp-rec-espaces label:has(input:checked) { border-color: var(--esp-vert); }`), 'un espace coché garde son cadre vert');
  assert.ok(BLOC.includes('.esp-salle__resas .esp-etiquette:not([aria-pressed="true"]):not(.est-reperee) { border-color: transparent; background: transparent; }'), 'une réservation choisie ou repérée garde son cadre');
  assert.ok(BLOC.indexOf('@media screen and (min-width: 1340px)') < BLOC.indexOf('.esp-salle__resas {'), 'seulement là où la liste est en colonne');
  assert.ok(BLOC.includes(`${P} .espace .esp-bilan__tuile[aria-expanded="true"] {`), 'une tuile de bilan ouverte reste marquée');
});

test('le point médian ne commence plus une ligne à l\'écran ; le document imprimé n\'est pas touché', () => {
  assert.equal((REC.match(/<dd>\$\{e\(l\.valeur\)\.replaceAll\(' · ', '&nbsp;· '\)\}<\/dd>/g) || []).length, 1, 'la fiche du jour J, à l\'écran');
  assert.equal((REC.match(/<dd>\$\{e\(l\.valeur\)\}<\/dd>/g) || []).length, 2, 'les deux rendus du document imprimé restent tels quels');
  assert.ok(REC.includes("'Capacité à renseigner'}&nbsp;· ${saison}"), 'la liste des espaces');
});
