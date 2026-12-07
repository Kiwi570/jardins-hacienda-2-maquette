/* v7.25.0 · La rubrique Demandes dans le nouvel habillage (suite de la direction validée par Paul le 5 décembre 2026).
   Ces contrôles lisent les fichiers ; la mise en page est vérifiée à l'écran (`livraison-v7.25.0.md`) et par l'audit
   (parcours « prête à présenter » : la bande, les tuiles, la première demande dans le premier écran). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), VUE = lire('assets/js/espace-vue-demandes.js'), AUDIT = lire('_audit/parcours-espace.mjs');
/* Le bloc de la v7.25.0, jusqu'au bloc de la version suivante. */
const DEBUT = CSS.indexOf('v7.25.0 · La rubrique Demandes dans le nouvel habillage'), SUITE = CSS.indexOf('v7.26.0 · La rubrique Agenda dans le nouvel habillage'), BLOC = CSS.slice(DEBUT, SUITE > DEBUT ? SUITE : undefined);
const ech = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ETAT = '.esp-scene[data-scenario]:not(.est-compacte):not([hidden]) ~ .esp-app';

test('la bande dit ce qui attend, une fois, et l\'explication existe en deux places dont une seule se voit', () => {
  assert.match(VUE, /<header class="esp-bande esp-bande--demandes" data-bande="demandes">/);
  assert.match(VUE, /<p class="esp-bande__titre">\$\{nb \? `\$\{pluriel\(nb, 'demande'\)\} \$\{nb > 1 \? 'attendent' : 'attend'\} une réponse\.` : 'Tout a une réponse\.'\}<\/p><p class="esp-bande__aide">\$\{aide\}<\/p>/);
  assert.match(VUE, /<p class="esp-aide esp-bande-aide-bas">\$\{aide\}<\/p>`;/);
  /* Le texte d'explication n'a pas changé, y compris ce qui n'est pas encore partagé en mode connecté. */
  assert.match(VUE, /const aide = typo\(ctx\(\)\.exemples === false \? 'Les demandes de table du site arrivent ici, sur tous vos appareils\. Réception, traiteur, carte cadeau et question ne sont pas encore partagées\.' : 'Les cinq formulaires du site arrivent ici : table, réception, traiteur, carte cadeau, question\.'\);/);
  assert.match(BLOC, /\.esp-bande-aide-bas \{ display: none; \}/);
  const tel = BLOC.slice(BLOC.indexOf('@media (max-width: 760px) {')); assert.match(tel.slice(0, tel.indexOf('\n}\n')), /\.esp-bande__aide \{ display: none; \}\s*\.esp-bande-aide-bas \{ display: block;/);
  /* La photo de la bande est une vraie photo de la maison. */
  assert.match(BLOC, /\.esp-bande--demandes \{ background: linear-gradient\([^;]*url\(\/assets\/images\/vraie\/lanternes-1280\.webp\)/);
  assert.ok(readFileSync(new URL('../../assets/images/vraie/lanternes-1280.webp', import.meta.url)).length > 10000);
});

test('les six filtres sont des tuiles : mêmes boutons, mêmes comptes, une icône en plus', () => {
  assert.match(VUE, /const FILTRES = \[\['tout', 'Tout'\], \['table', 'Tables'\], \['reception', 'Réceptions'\], \['traiteur', 'Traiteur'\], \['cadeau', 'Cartes cadeaux'\], \['question', 'Questions'\]\];/);
  assert.match(VUE, /<button type="button" class="esp-filtre esp-filtre--tuile\$\{compte\[id\] \? '' : ' est-zero'\}" data-filtre-demandes="\$\{id\}" aria-pressed="\$\{id === f\}"><span class="esp-filtre__ico" aria-hidden="true">\$\{ico\(id\)\}<\/span><span class="esp-filtre__nom">\$\{nom\}<\/span>\$\{compte\[id\] \? `<span class="esp-filtre__n" aria-label="\$\{compte\[id\]\} à traiter">\$\{compte\[id\]\}<\/span>` : ''\}<\/button>/);
  /* Chaque filtre a son dessin, « Tout » compris. */
  for (const id of ['tout', 'table', 'reception', 'traiteur', 'cadeau', 'question']) assert.match(VUE, new RegExp(`\\n  ${id}: '<`), id);
  /* Sur la photo, chaque tuile porte son fond sombre ; le zéro est dessiné, discret ; la tuile active est claire. */
  assert.match(BLOC, /\.esp-filtre--tuile \{[^}]*min-height: 52px;[^}]*background: rgba\(28, 23, 18, \.62\);/);
  assert.match(BLOC, /\.esp-filtre--tuile\.est-zero::after \{ content: "0";/);
  assert.match(BLOC, /\.esp-filtre--tuile\[aria-pressed="true"\] \{ border-color: var\(--e-surface\); background: var\(--e-surface\);/);
  assert.match(BLOC, /\.esp-filtre--tuile:focus-visible \{ outline: 3px solid #f3c97a;/);
  /* Jamais sous 44 px de haut : au téléphone, sous 1280 px, consignes développées. */
  for (const m of BLOC.matchAll(/\.esp-filtre--tuile \{[^}]*min-height: (\d+)px/g)) assert.ok(+m[1] >= 44, m[0]);
});

test('les listes ont un vrai titre, avec ce qui reste à traiter', () => {
  assert.match(VUE, /const nTraiter = tables\.length \+ neuves\.length;/);
  assert.match(VUE, /`<h3 class="esp-sous esp-sous--titre">À traiter\$\{nTraiter \? ` <span class="esp-acc__compte">\$\{nTraiter\}<\/span>` : ''\}<\/h3>`/);
  assert.match(VUE, /<h3 class="esp-sous esp-sous--titre">En cours et terminées<\/h3>/);
  assert.match(BLOC, /\.esp-sous--titre \{[^}]*font-family: var\(--police-titres\);[^}]*text-transform: none;/);
});

test('une demande ouverte utilise la largeur, et la touche Tab suit l\'écran', () => {
  /* Le message au client est écrit avant les étapes : il se range à droite des détails. */
  assert.match(VUE, /\$\{msg \? bulle\(msg\.texte, msg\.cle\) : ''\}\$\{etapes\}\n/);
  const ordi = BLOC.slice(BLOC.indexOf('  /* Une demande ouverte utilise la largeur')); const b = ordi.slice(0, ordi.indexOf('\n}\n'));
  assert.match(b, /\.esp-vue\[data-vue="demandes"\] \.esp-dem__corps \{ grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\);/);
  assert.match(b, /\.esp-dem__corps > \* \{ grid-column: 1 \/ -1; \}/);
  assert.match(b, /\.esp-dem__corps:has\(> \.esp-bulle\) > \.esp-bulle \{ grid-column: 2; grid-row: 1 \/ span 2; max-width: none; \}/);
  assert.match(b, /\.esp-dem__corps > \.esp-champ \{ grid-column: 1; \}\s*\.esp-vue\[data-vue="demandes"\] \.esp-dem__corps > \.esp-dem__taches \{ grid-column: 2; \}/);
});

test('les cartes de la rubrique changent, pas celles d\'Aujourd\'hui ni des autres rubriques', () => {
  /* Toute règle qui touche une carte de demande ou une table à confirmer est limitée à la rubrique Demandes. */
  const haut = (liste) => { const out = []; let n = 0, d = 0; for (let i = 0; i < liste.length; i++) { const c = liste[i]; if (c === '(') n++; else if (c === ')') n--; else if (c === ',' && !n) { out.push(liste.slice(d, i)); d = i + 1; } } out.push(liste.slice(d)); return out; };
  let vues = 0;
  for (const m of BLOC.matchAll(/^\s*([^{}@\/\n][^{}\n]*)\{/gm)) if (/\.esp-dem\b|\.esp-dem__|\.esp-dems\b|\.esp-resa\b|\.esp-resa__|\.esp-resas/.test(m[1])) for (const sel of haut(m[1])) { vues++; assert.match(sel, /\.esp-vue\[data-vue="demandes"\]/, sel.trim()); }
  assert.ok(vues >= 12, String(vues));
  /* Les colonnes alignées (état, boutons) ne s'appliquent qu'à partir de 1280 px : en dessous, la carte garde sa forme. */
  assert.match(BLOC, /@media screen and \(min-width: 1280px\) \{\s*\/\*[^*]*\*\/\s*\.esp-vue\[data-vue="demandes"\] \.esp-dem \{ grid-template-columns: minmax\(0, 1fr\) minmax\(300px, auto\);/);
});

test('consignes développées, à l\'ordinateur : la bande se resserre, sans réduire les cibles', () => {
  const i = BLOC.indexOf('/* Consignes de la démonstration développées, à l\'ordinateur (même règle qu\'en v7.24.1'); assert.ok(i > 0);
  const b = BLOC.slice(i, BLOC.indexOf('@media print {', i)); const regles = [...b.matchAll(/^\s*([^{}@\/\n][^{}\n]*)\{/gm)].map((m) => m[1].trim());
  assert.ok(regles.length >= 6); for (const r of regles) assert.ok(r.startsWith(ETAT), r);
  assert.match(b, new RegExp(`${ech(ETAT)} \\.esp-bande__aide \\{ display: none; \\}\\s*${ech(ETAT)} \\.esp-bande-aide-bas \\{ display: block;`));
  assert.match(b, new RegExp(`${ech(ETAT)} \\.esp-filtre--tuile \\{ min-height: 44px;`));
});

test('l\'audit contrôle la bande, les tuiles et la première demande à l\'écran dans les deux états des consignes', () => {
  assert.match(AUDIT, /faux\('Demandes : la bande et ses six tuiles', d\.bande > 0 && d\.tuiles === 6 && d\.petites === 0 && d\.actives === 'tout' && d\.comptes\[0\] === somme/);
  assert.match(AUDIT, /faux\('Demandes : la première demande à l\\'écran, consignes réduites', d\.action > 0 && d\.action <= d\.ecran/);
  assert.match(AUDIT, /faux\('Demandes : la première demande à l\\'écran, consignes développées', d\.action > 0 && d\.action <= d\.ecran && d\.aides === 1 && d\.petites === 0/);
});

test('le site public ne reçoit rien de la rubrique', () => {
  assert.doesNotMatch(lire('assets/css/site-public.css'), /esp-bande|esp-filtre--tuile|esp-sous--titre|lanternes-1280/);
});
