/* v7.27.0 · La rubrique Offres dans le nouvel habillage (troisième des cinq rubriques, « ok go » de Paul le 7 décembre 2026).
   Ces contrôles lisent les fichiers ; la mise en page est vérifiée à l'écran (`livraison-v7.27.0.md`) et par l'audit
   (parcours « prête à présenter » : la bande de La carte, du catalogue, des soirées et de l'ardoise). */
/* v7.36.0 (« Clair et net ») : les bandes ne sont plus sombres ; l'audit contrôle désormais un titre à l'encre sur carte blanche.
   La ligne de ce fichier qui cite ce contrôle de couleur suit l'audit ; rien d'autre n'y change. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), ESPACE = lire('assets/js/espace.js'), OFFRES = lire('assets/js/espace-vue-offres.js'), CARTE = lire('assets/js/espace-vue-carte.js'), AUDIT = lire('_audit/parcours-espace.mjs');
const DEBUT = CSS.indexOf('v7.27.0 · La rubrique Offres dans le nouvel habillage'), FIN = CSS.indexOf('v7.28.0 · La rubrique Clients dans le nouvel habillage');
const BLOC = CSS.slice(DEBUT, FIN > DEBUT ? FIN : undefined);
const ETAT = '.esp-scene[data-scenario]:not(.est-compacte):not([hidden]) ~ .esp-app';
const blocMedia = (debut) => { const i = BLOC.indexOf(debut); assert.ok(i >= 0, debut); return BLOC.slice(i, BLOC.indexOf('\n}\n', i)); };

test('une seule fabrique de bande pour les quatre écrans, avec l\'explication écrite dedans et dessous', () => {
  assert.match(OFFRES, /function bande\(\{ titre, aide, droite = '', attr = '', h3 = false \}\) \{/);
  assert.match(OFFRES, /<header class="esp-bande esp-bande--offres" data-bande="offres"><div class="esp-bande__texte"><\$\{h3 \? 'h3' : 'p'\} class="esp-bande__titre"\$\{attr\}>\$\{titre\}<\/\$\{h3 \? 'h3' : 'p'\}><p class="esp-bande__aide">\$\{aide\}<\/p><\/div>\$\{droite\}<\/header>/);
  assert.match(OFFRES, /suite: typo\(`<p class="esp-aide esp-bande-aide-bas esp-bande-aide-bas--suite" data-bande-suite>\$\{aide\}<\/p>`\)/);
  /* v7.29.0 : la fabrique rend aussi `enAttente`, pour la bande de Site. */
  assert.match(OFFRES, /return \{ barre, bande, tuile, zone, enAttente, rendreCatalogue, rendrePublication, clic, soumis, sources \};/);
  /* La bande n'est écrite qu'ici : les écrans passent par la fabrique. */
  assert.equal([OFFRES, CARTE, ESPACE].join('').split('esp-bande--offres').length - 1, 1);
  /* Une tuile : un nom, un nombre caché aux lecteurs d'écran, et le même nombre dit en entier pour eux. */
  assert.match(OFFRES, /<span class="esp-filtre__n"><span aria-hidden="true">\$\{n\}<\/span><span class="visuellement-cache">\$\{e\(quoi\(n\)\)\}<\/span><\/span>/);
});

test('La carte : le compte des plats en titre, les rubriques en tuiles, la barre de publication juste sous la bande', () => {
  assert.match(CARTE, /titre: `\$\{pluriel\(sur\.length, 'plat'\)\} sur la carte\$\{ep \? `, \$\{ep\} épuisé\$\{ep > 1 \? 's' : ''\} \$\{ce\(\)\}` : ''\}`, attr: ' data-carte-resume'/);
  assert.match(CARTE, /X\.offres\.tuile\(`data-aller-rubrique="\$\{e\(r\.id\)\}"`, r\.titre, r\.plats\.filter\(\(p\) => !p\.masque\)\.length,/);
  assert.match(CARTE, /aria-labelledby="onglet-carte-carte">\s*\$\{b\.tete\}\$\{X\.offres\.barre\('carte'\)\}\$\{b\.suite\}/);
  /* L'explication garde ses phrases et son lien vers la carte du site. */
  assert.match(CARTE, /le plat revient tout seul au service suivant\. Les prix, les textes et l'ordre des plats se préparent ici : le site ne change qu'à la publication\. <a class="esp-voir" href="\$\{e\(D\.pages\.carte\)\}">Voir la carte sur le site<\/a>/);
  assert.doesNotMatch(CARTE, /esp-bonjour/);
  /* La barre reste un enfant direct du panneau : sa mise à jour au fil de la frappe la retrouve. */
  assert.match(ESPACE, /\$\('#panneau-carte > \.esp-pub, #panneau-carte > \[data-pub-net\]', root\)/);
});

test('Tout le catalogue : sept tuiles avec leur compte (archives non comptées), les deux boutons de création dans la bande', () => {
  assert.match(OFFRES, /const actifs = tout\.filter\(\(x\) => !x\.archive\), nDe = \(k\) => \(k === 'tout' \? actifs\.length : actifs\.filter\(\(x\) => x\.type === k\)\.length\);/);
  assert.match(OFFRES, /titre: `\$\{pluriel\(actifs\.length, 'offre'\)\} dans votre catalogue`, attr: ' data-catalogue-resume'/);
  assert.match(OFFRES, /FILTRES\.map\(\(\[k, nom\]\) => tuile\(`aria-pressed="\$\{k === f\}" data-offre-filtre="\$\{k\}"`, nom, nDe\(k\),/);
  assert.match(OFFRES, /<p class="esp-bande__actions"><button type="button" class="bouton esp-ajouter" data-offre-nouvelle>[\s\S]{0,140}<span>Nouvelle offre<\/span><\/button><button type="button" class="esp-bouton" data-offre-nouvelle="emporter">Nouveau produit à emporter<\/button><\/p>/);
  /* La note sur les prix d'exemple reste, juste après la bande. */
  assert.match(OFFRES, /\$\{b\.tete\}\$\{b\.suite\}\s*<p class="esp-aide"><span class="esp-pastille">Exemple<\/span> Les prix marqués « Exemple » sont des montants de démonstration/);
});

test('Les soirées : le titre de la bande est celui de la liste à venir ; « Passés » garde son titre et son compte', () => {
  assert.match(ESPACE, /vOffres\.bande\(\{ titre: venir\.length \? `\$\{pluriel\(venir\.length, 'événement'\)\} à venir` : 'Aucun événement à venir', h3: true, attr: ' id="t-soirees" data-soirees-resume',/);
  assert.match(ESPACE, /droite: `<p class="esp-bande__actions"><button type="button" class="bouton esp-ajouter" data-nouvel-ev>\$\{ICO\.plus\}<span>Nouvel événement<\/span><\/button><\/p>`/);
  assert.match(ESPACE, /<ul class="esp-evs" aria-labelledby="t-soirees">/);
  assert.match(ESPACE, /<h3 class="esp-sous esp-sous--titre">Passés <span class="esp-acc__compte esp-acc__compte--calme">\$\{passes\.length\}<\/span><\/h3>/);
  assert.match(BLOC, /\.esp-acc__compte--calme \{ background: color-mix\(in oklab, var\(--couleur-texte\) 12%, transparent\); color: var\(--couleur-texte\); \}/);
});

test('L\'ardoise : la bande porte le titre de la carte, écrit une seule fois', () => {
  assert.match(CARTE, /X\.offres\.bande\(\{ titre: 'L\\'ardoise de la semaine', h3: true, attr: ' id="t-ardoise"', aide: 'Elle s\\'affiche sur La carte et au dos de la photo du chef, à l\\'accueil\.' \}\)/);
  assert.match(CARTE, /aria-labelledby="onglet-carte-ardoise">\$\{b\.tete\}\$\{X\.offres\.barre\('ardoise'\)\}\$\{b\.suite\}<div class="esp-grille esp-grille--textes">\$\{X\.ardoiseHtml\(\)\}<\/div>/);
  assert.match(ESPACE, /ardoise: `<article class="esp-carte esp-carte--large" aria-labelledby="t-ardoise">\s*<form class="esp-ardoises" data-form-ardoise>/);
  assert.equal([OFFRES, CARTE, ESPACE].join('').split('id="t-ardoise"').length - 1, 1);
  assert.equal([OFFRES, CARTE, ESPACE].join('').split('L\\\'ardoise de la semaine').length + [OFFRES, CARTE, ESPACE].join('').split('L\'ardoise de la semaine').length - 2, 1);
});

test('la bande : une vraie photo d\'assiette, des boutons lisibles dessus, des tuiles sans icône', () => {
  assert.match(BLOC, /\.esp-bande--offres \{[^}]*url\(\/assets\/images\/vraie\/plat-cheminee-1280\.webp\) center 58% \/ cover; \}/);
  assert.ok(readFileSync(new URL('../../assets/images/vraie/plat-cheminee-1280.webp', import.meta.url)).length > 10000);
  assert.match(BLOC, /\.esp-bande--offres \.esp-bande__titre \{ color: inherit; \}/);
  assert.match(BLOC, /\.esp-bande--offres \.esp-bouton \{ border-color: rgba\(255, 253, 248, \.34\); background: rgba\(28, 23, 18, \.58\); color: var\(--e-surface\); \}/);
  assert.match(BLOC, /\.esp-bande--offres :is\(a, button\):focus-visible \{ outline: 3px solid #f3c97a; outline-offset: 2px; \}/);
  assert.match(BLOC, /\.esp-filtre--simple \{ grid-template-columns: minmax\(0, 1fr\) auto; padding-left: 14px; \}/);
  assert.match(BLOC, /\.esp-filtres--genres \{ flex: 1 1 100%; grid-template-columns: repeat\(7, minmax\(0, 1fr\)\); \}/);
  /* Les cartes prennent l'ombre de l'habillage ; ce qui est retiré, archivé ou passé garde son aspect. */
  assert.match(BLOC, /\.esp-vue\[data-vue="carte"\] :is\(\.esp-plat:not\(\.est-masque\), \.esp-offre:not\(\.est-archive\), \.esp-evs:not\(\.esp-evs--passes\) \.esp-ev, \.esp-carte\) \{ border-color: transparent; box-shadow: var\(--e-ombre-carte\); \}/);
});

test('téléphone et consignes développées : l\'explication se lit une seule fois, les boutons gardent leur ligne', () => {
  const tel = blocMedia('@media (max-width: 760px) {');
  assert.match(tel, /\.esp-filtres--rubriques, \.esp-filtres--genres \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
  assert.match(tel, /\.esp-bande--offres \.esp-bande__actions > :is\(\.bouton, \.esp-bouton\) \{ flex: 1 1 0;[^}]*font-size: var\(--e-t-note\);[^}]*white-space: normal;/);
  /* Consignes développées, à l'ordinateur : la bande d'Offres garde son explication, la copie du dessous reste cachée. */
  const b = blocMedia('@media screen and (min-width: 1000px) {'); const regles = [...b.matchAll(/^\s*([^{}@\/\n][^{}\n]*)\{/gm)].map((m) => m[1].trim());
  assert.equal(regles.length, 2); for (const r of regles) assert.ok(r.startsWith(ETAT), r);
  assert.match(b, /\.esp-bande--offres \.esp-bande__aide \{ display: block; \}/); assert.match(b, /\.esp-bande-aide-bas--suite \{ display: none; \}/);
  /* Aucune règle du bloc ne masque l'explication de la bande elle-même. */
  assert.doesNotMatch(BLOC, /\.esp-bande__aide \{[^}]*display: none/);
});

test('l\'audit contrôle la bande des quatre écrans et rend l\'onglet de départ', () => {
  for (const t of ['Offres, La carte : la bande, le compte des plats, les rubriques en tuiles', 'Offres, Tout le catalogue : la bande, sept tuiles, deux boutons', 'Offres, Les soirées : la bande titre la liste à venir', 'Offres, L\\\'ardoise : la bande porte le titre de la carte']) assert.ok(AUDIT.includes(`faux('${t}', commun(o) && `), t);
  assert.match(AUDIT, /commun = \(o\) => o\.bande && o\.premier && o\.encre && o\.aides === 1 && o\.petites === 0 && o\.petits === 0;/);
  assert.match(AUDIT, /o\.tuiles === 7 && o\.actives === 1 && o\.comptes\[0\] === somme\(o\.comptes\.slice\(1\)\) && o\.boutons === 2/);
  assert.match(AUDIT, /await og\('ardoise'\); o = await of\(\);[\s\S]{0,400}await og\(depart\); await aller\(page, 'demandes'\); \}/);
});

test('le site public ne reçoit rien de la rubrique', () => {
  assert.doesNotMatch(lire('assets/css/site-public.css'), /esp-bande--offres|esp-filtre--simple|esp-acc__compte--calme|plat-cheminee-1280\.webp\) center 58%/);
});
