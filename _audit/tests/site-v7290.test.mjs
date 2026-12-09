/* v7.29.0 · La rubrique Site dans le nouvel habillage (cinquième des cinq rubriques ; demande de Paul du 7 décembre 2026,
   21 h 11 : finir l'habillage sans l'attendre). Ces contrôles lisent les fichiers ; la mise en page est vérifiée à
   l'écran (`livraison-v7.29.0.md`) et par l'audit (parcours « prête à présenter » : la bande, l'onglet Publication). */
/* v7.36.0 (« Clair et net ») : les bandes ne sont plus sombres ; l'audit contrôle désormais un titre à l'encre sur carte blanche.
   Les lignes de ce fichier qui citent ces contrôles de couleur suivent l'audit ; rien d'autre n'y change. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), ESPACE = lire('assets/js/espace.js'), OFFRES = lire('assets/js/espace-vue-offres.js'), AUDIT = lire('_audit/parcours-espace.mjs');
const DEBUT = CSS.indexOf('v7.29.0 · La rubrique Site dans le nouvel habillage'), FIN = CSS.indexOf('v7.30.0 · Les restes de l\'habillage');
const BLOC = CSS.slice(DEBUT, FIN > DEBUT ? FIN : undefined);
const ETAT = '.esp-scene[data-scenario]:not(.est-compacte):not([hidden]) ~ .esp-app';
const blocMedia = (debut) => { const i = BLOC.indexOf(debut); assert.ok(i >= 0, debut); return BLOC.slice(i, BLOC.indexOf('\n}\n', i)); };

test('la bande ouvre la rubrique, avant les onglets', () => {
  assert.match(ESPACE, /\$\('\[data-esp-rendu="site"\]', root\)\.innerHTML = `\$\{bandeSite\(\)\}<div class="esp-onglets" role="tablist" aria-label="Ce que vous changez sur le site">/);
  assert.match(ESPACE, /<header class="esp-bande esp-bande--site" data-bande="site" data-bande-attente="\$\{n\}">/);
  assert.equal(ESPACE.split('esp-bande--site').length - 1, 1);
  /* Les cinq onglets et le renvoi vers les soirées ne changent pas. */
  assert.match(ESPACE, /const ONGLETS = \[\['horaires', 'Annonce et horaires'\], \['textes', 'Textes'\], \['messages', 'Messages'\], \['photos', 'Photos'\], \['publication', 'Publication'\]\];/);
});

test('elle dit ce qui attend la publication, sans rien affirmer de plus que les zones', () => {
  assert.match(OFFRES, /const enAttente = \(\) => enPreparation\(sources\(\), S\(\)\);/);
  assert.match(ESPACE, /const titreSite = \(n\) => \(n \? `\$\{n\} à publier` : 'Tout est publié'\);/);
  assert.match(ESPACE, /const detailSite = \(n\) => \(n \? ` : \$\{pluriel\(n, 'élément'\)\} en préparation, pas encore sur le site` : ''\);/);
  /* « Sur cet appareil » : la publication de la démonstration, comme celle du site d'essai, est gardée dans le navigateur. */
  assert.match(ESPACE, /<span data-bande-etat>\$\{titreSite\(n\)\}<\/span><span class="visuellement-cache" data-bande-detail>\$\{detailSite\(n\)\}<\/span> <span class="esp-pastille esp-bande__marque">Sur cet appareil<\/span>/);
  /* Le bouton mène à l'onglet Publication ; il n'est pas répété dans cet onglet. */
  assert.match(ESPACE, /\$\{n && etat\.onglet !== 'publication' \? '<button type="button" class="bouton" data-aller="site" data-onglet="publication">Voir ce qui attend<\/button>' : ''\}/);
});

test('l\'accès à la mise en main est dans la bande, avec ses repères d\'origine', () => {
  assert.match(ESPACE, /<p class="esp-mise__acces" data-mise-acces><button type="button" class="esp-lien" data-mise-ouvrir>Préparer l'outil pour votre restaurant<\/button> <span>Relire vos réglages, rubrique par rubrique\.<\/span><\/p><\/div>\s*<\/header>/);
  assert.equal(ESPACE.split('data-mise-acces').length - 1, 1);
  assert.match(BLOC, /\.esp-bande--site \.esp-mise__acces \.esp-lien \{ color: var\(--e-surface\); \}/);
  assert.match(blocMedia('@media (max-width: 1599px) {'), /\.esp-bande--site \.esp-mise__acces span \{ display: none; \}/);
});

test('pendant la frappe, seul le titre de la bande suit : sa hauteur ne change pas', () => {
  assert.match(ESPACE, /X\.majZones = \(\) => \{ majBandeSite\(\); if \(etat\.pub\) return;/);
  assert.match(ESPACE, /function majBandeSite\(\) \{ const b = \$\('\[data-bande="site"\]', root\); if \(!b\) return; const n = vOffres\.enAttente\(\)\.length; if \(String\(n\) === b\.dataset\.bandeAttente\) return; b\.dataset\.bandeAttente = n; \$\('\[data-bande-etat\]', b\)\.textContent = titreSite\(n\); \$\('\[data-bande-detail\]', b\)\.textContent = detailSite\(n\); \}/);
  /* La mise à jour au fil de la frappe ne redessine ni le bouton ni l'accès. */
  const maj = ESPACE.slice(ESPACE.indexOf('function majBandeSite()'), ESPACE.indexOf('\n', ESPACE.indexOf('function majBandeSite()')));
  assert.doesNotMatch(maj, /innerHTML|outerHTML/);
});

test('la bande est basse : une ligne à l\'ordinateur, deux au téléphone, sans explication', () => {
  assert.match(BLOC, /\.esp-bande--site \{ gap: 10px 20px; margin-bottom: 14px; padding-top: 12px; padding-bottom: 12px; background: [^}]*url\(\/assets\/images\/vraie\/piscine-pergola-1280\.webp\) center 60% \/ cover; \}/);
  assert.ok(readFileSync(new URL('../../assets/images/vraie/piscine-pergola-1280.webp', import.meta.url)).length > 10000);
  assert.doesNotMatch(ESPACE.slice(ESPACE.indexOf('function bandeSite()'), ESPACE.indexOf('function majBandeSite()')), /esp-bande__aide/);
  const tel = blocMedia('@media (max-width: 760px) {');
  assert.match(tel, /\.esp-bande--site \{ gap: 0; margin-bottom: 12px; padding: 10px 14px 2px; \}/);
  assert.match(tel, /\.esp-bande--site \.esp-mise__acces \{ padding: 0; border: 0; border-radius: 0; background: none; \}/);
  assert.match(BLOC, /\.esp-bande--site :is\(a, button\):focus-visible \{ outline: 3px solid #f3c97a; outline-offset: 2px; \}/);
});

test('les cartes des cinq onglets prennent l\'ombre de l\'habillage ; consignes développées, la bande se resserre', () => {
  assert.match(BLOC, /\.esp-vue\[data-vue="site"\] :is\(\.esp-carte, \.esp-photo, \.esp-attente-pub, \.esp-histo__ligne\) \{ border-color: transparent; box-shadow: var\(--e-ombre-carte\); \}/);
  const b = blocMedia('@media screen and (min-width: 1000px) {'); const regles = [...b.matchAll(/^\s*([^{}@\/\n][^{}\n]*)\{/gm)].map((m) => m[1].trim());
  assert.equal(regles.length, 1); assert.ok(regles[0].startsWith(ETAT));
});

test('l\'audit contrôle la bande et l\'onglet Publication, puis rend l\'onglet de départ', () => {
  assert.ok(AUDIT.includes('faux(\'Site : la bande ouvre la rubrique, au-dessus des onglets\', s.bande && s.premier && s.avantOnglets && s.encre && s.marque && s.acces && s.petits === 0 && s.etat === (s.n ? `${s.n} à publier` : \'Tout est publié\')'));
  assert.ok(AUDIT.includes('faux(\'Site : la bande compte ce qui attend dans Publication\', s.onglet === \'publication\' && s.n === s.attentes'));
  assert.match(AUDIT, /\[role="tab"\]\[data-onglet="\$\{depart\}"\]`\)\.click\(\); await attendre\(300\); await aller\(page, 'demandes'\); \}/);
});

test('le site public ne reçoit rien de la rubrique', () => {
  assert.doesNotMatch(lire('assets/css/site-public.css'), /esp-bande--site|esp-bande__marque|piscine-pergola-1280\.webp\) center 60%/);
});
