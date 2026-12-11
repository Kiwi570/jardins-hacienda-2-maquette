/* v7.41.0 · Les derniers écrans : fiche d'une commande, d'une demande de carte cadeau, d'une carte émise, mise en
   main, et les textes serrés des très petits téléphones. Ces contrôles lisent la feuille de style et cinq modules :
   le bloc n'habille que l'espace, sans `!important` ni animation nommée ; la tête colorée des trois fiches a ses
   marges ; les lignes d'une carte blanche n'ont plus de boîte ; la mise en main a une tête, à l'écran seulement ;
   le point médian reste accroché au mot qui le précède, sans que le texte lu change ; sous 380 px, une ligne de
   réservation et un plat donnent toute la largeur au texte ; entre 701 et 1239 px, le tableau des horaires range
   le midi et le soir l'un sous l'autre au lieu de sortir de sa carte. L'apparence elle-même est vérifiée à l'écran
   (compte rendu : `_exploitation/livraison-v7.41.0.md`). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), PUBLIC = lire('assets/css/site-public.css');
const COMMERCE = lire('assets/js/espace-vue-commerce.js'), MISE = lire('assets/js/espace-vue-mise.js'), SERVICE = lire('assets/js/espace-vue-service.js'), ACCUEIL = lire('assets/js/espace-vue-accueil.js'), ESPACE = lire('assets/js/espace.js'), OFFRES = lire('assets/js/espace-vue-offres.js');
const d40 = CSS.indexOf('v7.40.0 · Les petits défauts connus'), debut = CSS.indexOf('v7.41.0 · Les derniers écrans');
const BLOC = CSS.slice(CSS.indexOf('*/', debut) + 2);
const P = 'html[data-page="espace"]:not(#_):not(#__)';
const regle = (sel) => { const i = BLOC.indexOf(`${P} ${sel} {`); assert.ok(i >= 0, `règle absente : ${sel}`); return BLOC.slice(i, BLOC.indexOf('}', i)); };

test('le bloc existe, après celui de la v7.40.0, et il n\'habille que l\'espace', () => {
  assert.ok(debut > d40 && d40 > 0); assert.equal(CSS.indexOf('v7.42.0 · '), -1, 'ce test borne le bloc à la fin de la feuille : à revoir quand une version suivante écrit des styles');
  const sans = BLOC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]+\{/g, '');
  const couper = (liste) => { const out = []; let d = 0, c = ''; for (const ch of liste) { if (ch === '(') d += 1; if (ch === ')') d -= 1; if (ch === ',' && d === 0) { out.push(c); c = ''; } else c += ch; } out.push(c); return out.map((x) => x.trim()).filter(Boolean); };
  const selecteurs = [...sans.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => couper(m[1]));
  assert.ok(selecteurs.length > 40, `${selecteurs.length} sélecteurs`);
  assert.deepEqual(selecteurs.filter((s) => !s.startsWith(P)), []);
  assert.ok(!BLOC.includes('!important')); assert.ok(!/@keyframes|@property/.test(BLOC));
  assert.ok(!PUBLIC.includes(':not(#__)')); assert.ok(!PUBLIC.includes('esp-mise__tete'));
});

test('la tête colorée des fiches commande, demande de carte et carte émise a ses marges', () => {
  const r = regle('.esp-vue[data-vue="demandes"] .esp-com:not([data-com-preparation], [data-com-cartes]) > .esp-rec-tete');
  assert.match(r, /padding: 18px clamp\(18px, 2\.6vw, 36px\) 20px/);
  /* Les trois fiches portent bien cette tête, et les deux listes (préparation, cartes émises) gardent la leur. */
  assert.equal((COMMERCE.match(/<header class="esp-rec-tete">/g) || []).length, 5);
  assert.ok(COMMERCE.includes('data-com-preparation>') && COMMERCE.includes('data-com-cartes'));
  /* Au téléphone, la marge vient du bloc v7.40.0 : la règle d'ici ne commence qu'à 761 px. */
  const avant = BLOC.slice(0, BLOC.indexOf(r)); assert.ok(avant.lastIndexOf('@media screen and (min-width: 761px) {') >= 0);
});

test('dans une carte blanche, les lignes n\'ont plus de boîte ; les encadrés sont des plages à plat', () => {
  const i = BLOC.indexOf(`${P} .espace .esp-com-ligne, ${P} .espace .esp-com-usage {`); assert.ok(i >= 0);
  const r = BLOC.slice(i, BLOC.indexOf('}', i)); assert.match(r, /border: 0/); assert.match(r, /background: transparent/);
  assert.ok(BLOC.includes('.esp-com-ligne + .esp-com-ligne') && BLOC.includes('inset 0 1px 0 var(--e-filet-fin)'));
  assert.match(regle('.espace :is(.esp-com-motif, .esp-com-effets, .esp-com-cap-produits, .esp-com-fiche)'), /background: var\(--couleur-fond\)/);
  /* Les deux dernières sections d'une fiche vont côte à côte à partir de 1200 px, par leur titre : rien ne dépend de leur rang. */
  for (const id of ['cmd-client-titre', 'cmd-histo-titre', 'cad-detail-titre', 'cad-histo-titre', 'carte-liens-titre', 'carte-histo-titre']) { assert.ok(BLOC.includes(`[aria-labelledby="${id}"]`), id); assert.ok(COMMERCE.includes(`aria-labelledby="${id}"`), id); }
});

test('la mise en main a une tête à la couleur d\'Aujourd\'hui, à l\'écran seulement', () => {
  assert.match(MISE, /<header class="esp-mise__tete"><h3 id="mise-titre" tabindex="-1">\$\{e\(TITRE\)\}<\/h3>\s*<p class="esp-mise__intro">[^<]+<\/p><\/header>/);
  const i = BLOC.indexOf(`${P} .espace .esp-mise__tete { padding`); assert.ok(i >= 0);
  const avant = BLOC.slice(0, i), ouvre = avant.lastIndexOf('@media screen {'); assert.ok(ouvre >= 0 && !avant.slice(ouvre).includes('\n}\n'), 'la couleur de la tête est dans un bloc « screen »');
  assert.match(BLOC.slice(i, BLOC.indexOf('}', i)), /#ffe28f 0%, #ffc02e 100%/);
  assert.match(regle('.espace .esp-mise'), /background: transparent/);
  assert.match(regle('.espace .esp-mise__lignes'), /background: var\(--couleur-fond\)/);
});

test('le point médian reste accroché au mot qui le précède, sans changer le texte', () => {
  /* Lignes de détail des commandes et des cartes : plus aucun « espace, point médian » ordinaire. */
  const quoi = [...COMMERCE.matchAll(/<p class="esp-com-ligne__quoi">.*?<\/p>/g)].map((m) => m[0]);
  assert.ok(quoi.length >= 7, `${quoi.length} lignes`); for (const q of quoi) assert.ok(!q.includes(' · '), q.slice(0, 80));
  assert.ok(quoi.some((q) => q.includes('&nbsp;· ')));
  const detail = SERVICE.match(/<p class="esp-frise__detail">.*?<\/p>/)[0]; assert.ok(!detail.includes(' · ') && detail.includes('&nbsp;· pas encore de table'));
  assert.ok(ACCUEIL.includes("<small>${e(typo(x.detail)).replaceAll(' · ', '&nbsp;· ')}</small>"));
  assert.ok(ESPACE.includes("esp-ev__date\">${e(maj(fmt(x.debut.slice(0, 10))))}&nbsp;· ${x.service === 'midi' ? 'midi' : 'soir'}"));
  assert.ok(OFFRES.includes('<p class="esp-offre__detail">${e(TYPES[x.type])}&nbsp;· ${e(x.categorie)}&nbsp;· sert pour : ${e(ou)}</p>'));
});

test('sous 380 px, le texte reçoit toute la largeur : chiffres en lignes, réservation et plat sur une colonne', () => {
  const i = BLOC.indexOf('@media (max-width: 380px) {'); assert.ok(i >= 0); const m = BLOC.slice(i);
  assert.ok(m.includes(`${P} .espace .esp-resas > .esp-resa > .esp-resa__qui { grid-column: 1 / -1; grid-row: 2; }`));
  /* Le bouton d'une ligne (« Arrivés ») avait une place écrite ailleurs, en ligne 2 : il passe dessous, sans recouvrir le détail. */
  assert.ok(m.includes(`${P} .espace .esp-resas > .esp-resa > .esp-resa__actions { grid-column: 1 / -1; grid-row: 3; }`));
  assert.ok(m.includes(`${P} .espace .esp-plats > .esp-plat { grid-template-columns: minmax(0, 1fr); }`));
  assert.ok(m.includes(`${P} .espace .esp-acc__chiffres { grid-template-columns: minmax(0, 1fr); }`));
  assert.ok(m.includes(`${P} .espace .esp-acc__raccourcis > * { flex-basis: 100%; }`));
  /* Aucune taille de texte n'est réduite pour faire tenir : le bloc n'écrit de taille que pour deux titres. */
  const tailles = [...BLOC.matchAll(/font-size: ([^;]+);/g)].map((x) => x[1]); assert.deepEqual(tailles.filter((t) => !/^clamp\(26px|^var\(--e-t-h4\)/.test(t)), []);
});

test('entre 701 et 1239 px, le tableau des horaires tient dans sa carte', () => {
  const i = BLOC.indexOf('@media (min-width: 701px) and (max-width: 1239px) {'); assert.ok(i >= 0); const m = BLOC.slice(i, BLOC.indexOf('\n}\n', i));
  assert.ok(m.includes(`${P} .espace .esp-horaires tbody tr { display: grid; grid-template-columns: 130px minmax(0, 1fr);`));
  assert.ok(m.includes(`${P} .espace .esp-horaires td { grid-column: 2; }`));
  /* L'en-tête reste lu par les lecteurs d'écran : il est rogné, pas retiré. */
  assert.ok(m.includes('clip-path: inset(50%)') && !m.includes('display: none'));
  assert.ok(m.includes(`${P} .espace .esp-form-fermeture { grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); }`));
});
