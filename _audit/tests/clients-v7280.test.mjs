/* v7.28.0 · La rubrique Clients dans le nouvel habillage (quatrième des cinq rubriques, « ok go » de Paul le 7 décembre 2026).
   Ces contrôles lisent les fichiers ; la mise en page est vérifiée à l'écran (`livraison-v7.28.0.md`) et par l'audit
   (parcours « prête à présenter » : la bande, la liste et son compte, la ligne unique à l'ordinateur, un filtre). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), VUE = lire('assets/js/espace-vue-clients.js'), FICHE = lire('assets/js/espace-vue-client.js'), AUDIT = lire('_audit/parcours-espace.mjs');
const DEBUT = CSS.indexOf('v7.28.0 · La rubrique Clients dans le nouvel habillage'), FIN = CSS.indexOf('v7.29.0 · La rubrique Site dans le nouvel habillage');
const BLOC = CSS.slice(DEBUT, FIN > DEBUT ? FIN : undefined);
const ETAT = '.esp-scene[data-scenario]:not(.est-compacte):not([hidden]) ~ .esp-app';
const blocMedia = (debut) => { const i = BLOC.indexOf(debut); assert.ok(i >= 0, debut); return BLOC.slice(i, BLOC.indexOf('\n}\n', i)); };

test('la bande : le nombre de clients, la période, la recherche, les quatre filtres', () => {
  assert.match(VUE, /<header class="esp-bande esp-bande--clients" data-bande="clients">/);
  assert.match(VUE, /<p class="esp-bande__titre" data-clients-total>\$\{total \? pluriel\(total, 'client'\) : 'Vos clients'\}<\/p><p class="esp-bande__aide esp-intro">\$\{aide\}<\/p>/);
  /* La phrase d'avant, moins le compte passé en titre : la période reste dite, avec le mode d'emploi. */
  assert.match(VUE, /const aide = total \? `Sur la période affichée, du \$\{e\(fmt\(ajouter\(A\.iso, -7\)[^`]*au \$\{e\(fmt\(ajouter\(A\.iso, 28\)[^`]* : dans l'agenda, les demandes et vos notes\. Touchez un nom pour ouvrir sa fiche\.` : 'Les clients de vos réservations et de vos demandes\.';/);
  /* La recherche garde son champ, son libellé et ses repères ; elle est dans la bande. */
  assert.match(VUE, /<p class="esp-champ esp-clients__champ"><label for="clients-recherche">Retrouver un client<\/label><input id="clients-recherche" type="search" data-clients-recherche value="\$\{e\(etat\.rechercheClients\)\}" placeholder="Un nom ou un numéro de téléphone"/);
  assert.ok(VUE.indexOf('data-bande="clients"') < VUE.indexOf('id="clients-recherche"') && VUE.indexOf('id="clients-recherche"') < VUE.indexOf('</header>'));
  /* Les quatre filtres : la fabrique de tuiles d'Offres, avec le compte de chaque filtre. */
  assert.match(VUE, /const nDe = \{ tous: total, venir: tous\.filter\(\(c\) => c\.aVenir > 0\)\.length, habitues: tous\.filter\(\(c\) => c\.habitue\)\.length, demandes: tous\.filter\(\(c\) => c\.demandes\.length > 0\)\.length \};/);
  assert.match(VUE, /FILTRES\.map\(\(\[id, nom\]\) => X\.offres\.tuile\(`data-filtre-clients="\$\{id\}" aria-pressed="\$\{id === etat\.filtreClients\}"`, nom, nDe\[id\],/);
  assert.equal(VUE.split('esp-bande--clients').length - 1, 1);
});

test('l\'explication est écrite dans la bande et dessous ; les règles de filtre et de recherche ne changent pas', () => {
  assert.match(VUE, /<p class="esp-aide esp-intro esp-bande-aide-bas esp-bande-aide-bas--suite" data-bande-suite>\$\{aide\}<\/p>/);
  assert.match(VUE, /const l = tous\.filter\(\(c\) => \(etat\.filtreClients === 'venir' \? c\.aVenir > 0 : etat\.filtreClients === 'habitues' \? c\.habitue : etat\.filtreClients === 'demandes' \? c\.demandes\.length > 0 : true\) && \(q\.length < 2 \|\| correspond\(q, c\.nom, c\.telephone\)\)\);/);
  /* La note sur les fiches au même nom reste, sous la liste. */
  assert.match(VUE, /Deux fiches au même nom ne sont jamais réunies d'office/);
});

test('le compte sous la bande ne parle que lorsqu\'un filtre ou une recherche réduit la liste', () => {
  assert.match(VUE, /const compte = \(n, total\) => \(n && \(etat\.filtreClients !== 'tous' \|\| etat\.rechercheClients\.trim\(\)\.length >= 2\) \? `\$\{pluriel\(n, 'client'\)\} sur \$\{total\}` : ''\);/);
  assert.match(VUE, /<p class="esp-clients__compte" role="status" aria-live="polite" data-clients-compte>\$\{compte\(r\.n, total\)\}<\/p>/);
  /* À la frappe, seuls la liste et le compte sont redessinés : le champ garde son curseur. */
  assert.match(VUE, /\$\('\[data-clients-liste\]', root\)\.innerHTML = typo\(r\.html\); \$\('\[data-clients-compte\]', root\)\.textContent = compte\(r\.n, X\.clients\(\)\.length\);/);
  assert.match(BLOC, /\.esp-vue\[data-vue="clients"\] \.esp-clients__compte:empty \{ min-height: 0; margin: 0; \}/);
});

test('la bande : une vraie photo de la salle, un champ clair sur fond sombre, des repères de focus visibles', () => {
  assert.match(BLOC, /\.esp-bande--clients \{[^}]*url\(\/assets\/images\/vraie\/salle-soleil-1280\.webp\) center 62% \/ cover; \}/);
  assert.ok(readFileSync(new URL('../../assets/images/vraie/salle-soleil-1280.webp', import.meta.url)).length > 10000);
  assert.match(BLOC, /\.esp-bande--clients \.esp-clients__champ label \{ color: inherit; \}/);
  assert.match(BLOC, /\.esp-bande--clients \.esp-clients__champ input \{ border-color: transparent; background: var\(--e-surface\); color: var\(--couleur-texte\); \}/);
  assert.match(BLOC, /\.esp-bande--clients :is\(input, button\):focus-visible \{ outline: 3px solid #f3c97a; outline-offset: 2px; \}/);
  assert.match(BLOC, /\.esp-filtres--clients \{ flex: 1 1 100%; grid-template-columns: repeat\(4, minmax\(0, 1fr\)\); \}/);
  assert.match(blocMedia('@media (max-width: 760px) {'), /\.esp-filtres--clients \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
});

test('les lignes : l\'ombre de l\'habillage ; à partir de 1280 px, une ligne par client, les marques à droite', () => {
  assert.match(BLOC, /\.esp-vue\[data-vue="clients"\] \.esp-cli \{ border-color: transparent; box-shadow: var\(--e-ombre-carte\); \}/);
  const large = blocMedia('@media screen and (min-width: 1280px) {');
  assert.match(large, /\.esp-vue\[data-vue="clients"\] \.esp-cli \{ grid-template-columns: 40px minmax\(150px, 1\.1fr\) minmax\(130px, \.7fr\) minmax\(0, 1\.5fr\) minmax\(0, auto\); min-height: 60px; \}/);
  assert.match(large, /\.esp-vue\[data-vue="clients"\] \.esp-cli__marques \{ grid-column: 5; grid-row: 1; justify-content: flex-end; max-width: 340px; \}/);
  /* Les marques elles-mêmes ne changent pas : habitué, allergie, exemple, à vérifier. */
  assert.match(VUE, /<span class="esp-cli__marques">\$\{c\.habitue \? '<span class="esp-habitue">Habitué<\/span>' : ''\}\$\{c\.allergies\.length \?[\s\S]{0,200}\$\{c\.exemple \? '<span class="esp-source">Exemple<\/span>' : ''\}/);
});

test('consignes développées : la bande garde son explication ; la fiche client n\'est pas touchée', () => {
  const b = blocMedia('@media screen and (min-width: 1000px) {'); const regles = [...b.matchAll(/^\s*([^{}@\/\n][^{}\n]*)\{/gm)].map((m) => m[1].trim());
  assert.equal(regles.length, 1); assert.ok(regles[0].startsWith(ETAT)); assert.match(b, /\.esp-bande--clients \.esp-bande__aide \{ display: block; \}/);
  assert.doesNotMatch(BLOC, /esp-fiche|esp-modale/); assert.doesNotMatch(FICHE, /esp-bande/);
});

test('l\'audit contrôle la bande, la liste, la ligne unique et un filtre, puis rend le filtre de départ', () => {
  for (const t of ['Clients : la bande, la recherche et les quatre tuiles', 'Clients : sans filtre, la liste suit le titre et le compte se tait', 'Clients : une ligne par client à l\\\'ordinateur, le premier nom à l\\\'écran', 'Clients : un filtre fait parler le compte']) assert.ok(AUDIT.includes(`faux('${t}', `), t);
  assert.match(AUDIT, /c\.tuiles === 4 && c\.petites === 0 && c\.actives === 'tous' && c\.champ >= 43\.5 && c\.champBas > 0 && c\.champBas <= c\.nav && c\.aides === 1 && c\.periode/);
  assert.match(AUDIT, /await page\.locator\(`\[data-filtre-clients="\$\{depart\}"\]`\)\.click\(\); await attendre\(300\); await aller\(page, 'demandes'\); \}/);
  /* Le contrôle d'origine sur la période (v7.7.x) lit toujours la phrase : elle garde sa classe. */
  assert.match(AUDIT, /\/Sur la période affichée\/\.test\(await texte\('\[data-esp-rendu="clients"\] \.esp-intro'\)\)/);
});

test('le site public ne reçoit rien de la rubrique', () => {
  assert.doesNotMatch(lire('assets/css/site-public.css'), /esp-bande--clients|esp-filtres--clients|salle-soleil-1280\.webp\) center 62%/);
});
