/* v7.32.0 · L'écran Salle : le plan et ses réservations côte à côte (deuxième écran de « l'essentiel d'une démo »,
   choix de Paul du 8 décembre 2026). Ces contrôles lisent les fichiers ; la mise en page est vérifiée à l'écran
   (`livraison-v7.32.0.md`) et par l'audit (parcours « prête à présenter »). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), VUE = lire('assets/js/espace-vue-salle.js'), AUDIT = lire('_audit/parcours-espace.mjs');
const BLOC = CSS.slice(CSS.indexOf('v7.32.0 · L\'écran Salle : le plan et ses réservations côte à côte'), CSS.indexOf('v7.33.0 · '));
const C = '.esp-salle-carte';
const ech = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const blocDe = (debut) => { const i = BLOC.indexOf(debut); assert.ok(i >= 0, debut); return BLOC.slice(i, BLOC.indexOf('\n}\n', i)); };

test('à l\'ordinateur : le plan à gauche, une colonne à droite, et la place en trop va sous la colonne', () => {
  const large = blocDe('@media screen and (min-width: 1340px) {');
  assert.match(large, new RegExp(`${ech(C)} \\{ display: grid; grid-template-columns: minmax\\(0, 1fr\\) clamp\\(280px, 21vw, 400px\\); grid-template-rows: repeat\\(9, auto\\) 1fr; column-gap: 16px; align-items: start; padding: 16px; \\}`));
  /* Tout ce qui n'est pas le plan va dans la colonne de droite ; le plan occupe les dix rangées, dont la dernière, souple. */
  assert.match(large, new RegExp(`${ech(C)} > \\* \\{ grid-column: 2; min-width: 0; \\}`));
  assert.match(large, new RegExp(`${ech(C)} > \\.esp-salle__plan \\{ grid-column: 1; grid-row: 1 / 11; justify-self: center; width: 100%; max-width: max\\(700px, calc\\(\\(100vh - 470px\\) \\* 1\\.5625\\)\\); \\}`));
  assert.match(large, new RegExp(`${ech(C)} > \\.esp-aide \\{ grid-column: 1 / -1; grid-row: 11;`));
  assert.match(large, new RegExp(`${ech(C)} > \\.esp-plus \\{ grid-column: 1 / -1; grid-row: 12; \\}`));
  /* Le seuil laisse au plan plus de 620 px même avec une barre de défilement : en dessous, il repasserait en cases. */
  assert.doesNotMatch(BLOC, /@media screen and \(min-width: 1280px\)/);
});

test('la colonne de droite, dans l\'ordre : la réception, la consigne, la fiche de la table, les réservations, l\'aide au choix', () => {
  const large = blocDe('@media screen and (min-width: 1340px) {');
  assert.match(large, new RegExp(`${ech(C)} > \\.esp-rec-notice \\{ order: -3; \\}`));
  assert.match(large, new RegExp(`${ech(C)} > \\.esp-salle__consigne \\{ order: -2;`));
  assert.match(large, new RegExp(`${ech(C)} > \\.esp-salle__fiche \\{ order: -1;`));
  assert.match(large, new RegExp(`${ech(C)} > \\.esp-salle__resas \\{ display: grid; gap: 6px;`));
  /* Le titre reste dans la page pour les lecteurs d'écran : masqué, pas retiré. */
  assert.match(large, new RegExp(`${ech(C)} > h3 \\{ position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset\\(50%\\); white-space: nowrap; \\}`));
  assert.doesNotMatch(large, /> h3 \{[^}]*display: none/);
});

test('l\'ordre du code ne change pas : les réservations, la consigne, le plan et sa légende, l\'aide au choix, la fiche', () => {
  const i = (s) => { const n = VUE.indexOf(s); assert.ok(n >= 0, s); return n; };
  assert.ok(i('${listeApres ? \'\' : listeResas}') < i('<p class="esp-salle__consigne" role="status">') && i('<p class="esp-salle__consigne" role="status">') < i('<div class="esp-salle__plan">') && i('<div class="esp-salle__plan">') < i('${typo(aideChoix(p, ch) + ficheTable(p))}'));
  /* Le plan et sa légende forment un bloc, pour rester ensemble quand la colonne de droite s'allonge. */
  assert.match(VUE, /<div class="esp-salle__plan"><div class="esp-salle\$\{ch \? ' est-en-choix' : ''\}" data-salle>/);
  assert.match(VUE, /<li class="est-fermee">Fermée ou indisponible<\/li><\/ul><\/div>/);
});

test('sur le plan, chaque table réservée porte le nom ; au téléphone, le nom reste dans la case', () => {
  assert.match(VUE, /\$\{qui && !t\.horsSaison \? `<span class="esp-table__prenom" aria-hidden="true">\$\{e\(nom\(qui\)\)\}<\/span>` : ''\}/);
  /* Le texte lu par les lecteurs d'écran et le nom dans la case (téléphone) ne changent pas. */
  assert.match(VUE, /<span class="visuellement-cache" data-table-dit>/);
  assert.match(VUE, /<span class="esp-table__nom">\$\{e\(nom\(qui\)\)\} · <\/span>/);
  assert.match(BLOC, /\n\.esp-table__prenom \{ display: none; \}/);
  const noms = blocDe('@container (min-width: 660px) {');
  assert.match(noms, /\.esp-table__prenom \{ display: block; position: absolute; left: 50%; top: calc\(100% \+ 2px\); translate: -50% 0; white-space: nowrap; font-size: var\(--e-t-petit\); font-weight: 700; line-height: 14px; color: var\(--couleur-texte\); \}/);
  /* Le nom n'est jamais coupé (pas de points de suspension), et se lit sur fond clair sous une table occupée. */
  assert.doesNotMatch(noms, /esp-table__prenom \{[^}]*(text-overflow|overflow: hidden|max-width)/);
  assert.match(noms, /\.esp-table\.est-t-occupee > \.esp-table__prenom \{ padding: 0 7px; border-radius: var\(--e-r-plein\); background: var\(--esp-vert-clair\); \}/);
  assert.match(noms, /\.esp-table:has\(> \.esp-table__prenom\) > \.esp-table__qui \{ top: calc\(100% \+ 17px\); line-height: 15px; \}/);
});

test('rien ne se recouvre : « Proposée » sous la table libre, l\'assemblage à droite de la table', () => {
  const noms = blocDe('@container (min-width: 660px) {');
  assert.match(noms, /\.esp-table\.est-proposee:not\(:has\(> \.esp-table__prenom\)\) > \.esp-table__badge \{ top: calc\(100% \+ 4px\); \}/);
  assert.match(noms, /\.esp-table\.est-proposee:not\(:has\(> \.esp-table__prenom\)\):has\(> \.esp-table__etat\) > \.esp-table__badge \{ top: calc\(100% \+ 11px\); \}/);
  assert.match(blocDe('@container (min-width: 620px) {'), /\.esp-table__lien \{ top: 50%; left: calc\(100% \+ 3px\); translate: 0 -50%; \}/);
  /* Les noms des zones ne passent plus sous les étiquettes des tables. */
  assert.match(VUE, /<text x="470" y="212" text-anchor="middle">LES BAIES VITRÉES<\/text><text x="470" y="272" text-anchor="middle">LA GRANDE TABLE<\/text>/);
});

test('le téléphone ne bouge pas : le bloc du plan ne devient une mesure que sur le plan dessiné', () => {
  const plan = blocDe('@container (min-width: 620px) {');
  assert.match(plan, /\.esp-salle__plan \{ container-type: inline-size; margin-bottom: 12px; \}/);
  assert.match(plan, /\.esp-salle__plan > \.esp-salle__legende \{ margin-bottom: 0; \}/);
  assert.doesNotMatch(BLOC.replace(/@(container|media)[^{]*\{[\s\S]*?\n\}\n/g, ''), /container-type/);
  /* Les règles d'origine du plan (v7.7.6) et la liste sous le plan au téléphone (v7.17.0) sont intactes. */
  assert.match(CSS, /@container \(min-width: 620px\) \{\n  \.esp-salle \{ display: block; position: relative; aspect-ratio: 1000 \/ 640; margin-bottom: 6px; \}/);
  assert.match(VUE, /matchMedia\('\(max-width: 760px\)'\)\.matches/);
});

test('une réservation montre sa table, une table montre sa réservation : un repère, rien d\'enregistré', () => {
  assert.match(VUE, /data-choisir-resa="\$\{e\(r\.id\)\}" data-sur-table="\$\{e\(place \? r\.table : ''\)\}"/);
  const i = VUE.indexOf('const reperer = (cible, oui) =>'), j = VUE.indexOf('function change(t) {'); assert.ok(i > 0 && j > i);
  const rep = VUE.slice(i, j);
  assert.match(rep, /\[\['pointerover', true\], \['pointerout', false\], \['focusin', true\], \['focusout', false\]\]/);
  assert.match(rep, /classList\.toggle\('est-reperee'/);
  assert.doesNotMatch(rep, /agir\(|X\.rendre\(|etat\./);
  assert.match(BLOC, /\n\.esp-table\.est-reperee \{ box-shadow: 0 0 0 3px var\(--or\); \}/);
  assert.match(BLOC, /\n\.esp-etiquette\.est-reperee \{ border-color: var\(--or-fonce\); box-shadow: inset 0 0 0 1px var\(--or-fonce\); \}/);
});

test('le plan reste à l\'écran quand la colonne de droite est longue, seulement sur un écran assez haut', () => {
  const colle = blocDe('@media screen and (min-width: 1340px) and (min-height: 700px) {');
  assert.match(colle, new RegExp(`${ech(C)} > \\.esp-salle__plan \\{ position: sticky; top: calc\\(var\\(--esp-barre-h, 68px\\) \\+ 12px\\); \\}`));
});

test('l\'audit contrôle la disposition, les noms, le repère et la fiche, puis rend l\'onglet de départ', () => {
  assert.ok(AUDIT.includes('faux(\'Agenda, Salle : le plan et les réservations côte à côte, ou dans l\\\'ordre d\\\'avant\', (taille.w >= 1340 ? sa.resas.g >= sa.plan.d && sa.resas.h < sa.plan.b : sa.resas.b <= sa.plan.h || sa.resas.h >= sa.plan.b) && sa.petits === 0,'));
  assert.ok(AUDIT.includes('faux(\'Agenda, Salle : chaque table réservée porte un nom lisible, sans recouvrir une autre table\','));
  assert.ok(AUDIT.includes('faux(\'Agenda, Salle : une réservation atteinte au clavier montre sa table\','));
  assert.ok(AUDIT.includes('faux(\'Agenda, Salle : la fiche d\\\'une table s\\\'ouvre à côté du plan à l\\\'ordinateur\','));
  assert.ok(AUDIT.includes('await page.locator(`.esp-onglets [data-onglets-resas][data-onglet="${departSalle}"]`).first().click();'));
});

test('le site public ne reçoit rien', () => {
  assert.doesNotMatch(lire('assets/css/site-public.css'), /esp-table__prenom|esp-salle__plan|est-reperee/);
});
